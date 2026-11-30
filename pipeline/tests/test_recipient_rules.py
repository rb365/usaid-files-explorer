"""Name-rule and subaward-dedupe checks that do not call USAspending."""

from __future__ import annotations

import unittest

import duckdb

from usaid_ledger.awards import _name_accepted, _pattern_accepts, apply_subaward_dedupe, fold_org_name
from usaid_ledger.gazetteer import ORGANIZATIONS
import re


def accepts(org_id: str, name: str) -> bool:
    org = next(item for item in ORGANIZATIONS if item["id"] == org_id)
    patterns = [re.compile(pattern) for pattern in org["recipient_patterns"]]
    upper = name.upper()
    return any(_pattern_accepts(pattern, upper) for pattern in patterns)


class RecipientRules(unittest.TestCase):
    def test_irex_legal_name_matches_and_lookalikes_do_not(self):
        self.assertTrue(accepts("irex", "INTERNATIONAL RESEARCH AND EXCHANGES BOARD INC."))
        self.assertTrue(accepts("irex", "INTERNATIONAL RESEARCH AND EXCHANGES BOARD"))
        self.assertTrue(accepts("irex", "IREX"))
        self.assertTrue(accepts("irex", "IREX, INC."))
        self.assertFalse(accepts("irex", "IREX ADVANCED INDUSTRIAL LLC"))
        self.assertFalse(accepts("irex", "FIREX, INC."))
        self.assertFalse(accepts("irex", "INTERNATIONAL RESEARCH AND EXCHANGES BOARD (I"))

    def test_exact_rules_still_reject_a_longer_different_name(self):
        self.assertTrue(accepts("internews", "INTERNEWS NETWORK, INC."))
        self.assertFalse(accepts("unicef", "UNICEF ZAMBIA"))
        self.assertFalse(accepts("unicef", "UNITED STATES FUND FOR UNICEF"))
        self.assertFalse(accepts("freedom-house", "FREEDOM HOUSE RECOVERY CENTER INC"))
        self.assertTrue(accepts("freedom-house", "FREEDOM HOUSE, INC."))
        self.assertFalse(accepts("google", "GOOGLE PUBLIC SECTOR LLC"))
        self.assertTrue(accepts("google", "GOOGLE LLC"))
        self.assertTrue(accepts("fhi360", "FAMILY HEALTH INTERNATIONAL (FHI)"))
        self.assertTrue(accepts("fhi360", "FAMILY HEALTH INTERNATIONAL"))
        self.assertFalse(accepts("fhi360", "FHI SOLUTIONS, LLC"))

    def test_ampersand_and_punctuation_fold_into_the_same_name(self):
        self.assertTrue(accepts("cepps", "CONSORTIUM FOR ELECTIONS & POLITICAL PROCESS STRENGTHENING"))
        self.assertTrue(accepts("cepps", "CONSORTIUM FOR ELECTIONS AND POLITICAL PROCESS STRENGTHENING"))
        self.assertFalse(accepts("cepps", "CEPPS"))
        self.assertTrue(accepts("icnl", "INTERNATIONAL CENTER FOR NOT FOR PROFIT LAW"))
        self.assertTrue(accepts("icnl", "INTERNATIONAL CENTER FOR NOT-FOR-PROFIT LAW, INC."))
        self.assertEqual(fold_org_name("The Johns Hopkins University"), "JOHNS HOPKINS UNIVERSITY")
        self.assertEqual(fold_org_name("THE JOHNS HOPKINS UNIVERSITY"), fold_org_name("Johns Hopkins University"))
        self.assertTrue(
            _name_accepted(
                {"name": "Johns Hopkins University", "recipient_patterns": []},
                [],
                "THE JOHNS HOPKINS UNIVERSITY",
            )
        )
        self.assertFalse(
            _name_accepted(
                {"name": "Johns Hopkins University", "recipient_patterns": []},
                [],
                "JOHNS HOPKINS HEALTH SYSTEM",
            )
        )
        self.assertFalse(
            _name_accepted(
                {"name": "Carnegie Corporation", "recipient_patterns": []},
                [],
                "THE CARNEGIE LLC",
            )
        )
        self.assertTrue(
            _name_accepted(
                {"name": "Guardian Foundation", "recipient_patterns": []},
                [],
                "GUARDIAN FOUNDATION INC",
            )
        )
        self.assertTrue(
            _name_accepted(
                {"name": "Johns Hopkins University", "recipient_patterns": []},
                [],
                "JOHNS HOPKINS UNIVERSITY (JHU)",
            )
        )


class SubawardDedupe(unittest.TestCase):
    def test_latest_report_and_exact_duplicate(self):
        con = duckdb.connect()
        con.execute(
            """
            CREATE TABLE subawards (
                subaward_key VARCHAR PRIMARY KEY,
                prime_generated_internal_id VARCHAR,
                prime_award_id VARCHAR,
                prime_recipient_name VARCHAR,
                subaward_id VARCHAR,
                subrecipient_name VARCHAR,
                amount DOUBLE,
                action_date DATE,
                description VARCHAR,
                source VARCHAR,
                source_url VARCHAR,
                query_id VARCHAR
            )
            """
        )
        rows = [
            ("old", "p1", "AID620A1100002", "FHI", "640.0086", "HOWARD UNIVERSITY", 100.0, "2019-01-01", "one", "prime_award_subawards", None, None),
            ("new", "p1", "AID620A1100002", "FHI", "0640.0086", "Howard University", 250.0, "2021-03-11", "one", "prime_award_subawards", None, None),
            ("kisumu-a", "p2", "AID615A1600011", "FHI", "1129.0006", "KISUMU MEDICAL AND EDUCATION TRUST", 23444620.0, "2019-06-11", "KMET", "prime_award_subawards", None, None),
            ("kisumu-b", "p2", "AID615A1600011", "FHI", "1129.0006", "Kisumu Medical and Education Trust", 23444620.0, "2019-06-11", "KMET", "prime_award_subawards", None, None),
            ("kisumu-early", "p2", "AID615A1600011", "FHI", "1129.0006", "Kisumu Medical and Education Trust", 448846.0, "2018-01-26", "KMET", "prime_award_subawards", None, None),
            ("bac-a", "p3", "72038823CA00007", "CHEMONICS", "HSEA-001", "BACBON LIMITED", 7548388.0, "2023-10-27", "BACBON WILL DEVELOP LMS.", "prime_award_subawards", None, None),
            ("bac-b", "p3", "72038823CA00007", "CHEMONICS", "HSEA-001", "BacBon Limited", 7548388.0, "2023-10-27", "BACBON WILL DEVELOP A LONGER SCOPE", "prime_award_subawards", None, None),
            ("copy-a", "p4", "AID1", "PRIME", "SUB-9", "SAME ORG", 50.0, "2022-01-01", "IDENTICAL SCOPE", "prime_award_subawards", None, None),
            ("copy-b", "p4", "AID1", "PRIME", "SUB-10", "Same Org", 50.0, "2022-01-01", "IDENTICAL SCOPE", "prime_award_subawards", None, None),
            ("void", "p1", "AID620A1100002", "FHI", "VOID", "SOMEONE", 10.0, "2020-01-01", "void", "prime_award_subawards", None, None),
            ("pact", "p5", "72044218LA00001", "FH", "18-H3A002-01", "PACT, INC.", 14492858.59, "2018-11-15", "PROMOTING", "prime_award_subawards", None, None),
            ("pact-zero", "p5", "72044218LA00001", "FH", "18-H3A002-01", "PACT, INC.", 0.0, "2023-06-15", "PROMOTING", "prime_award_subawards", None, None),
            ("plan", "p6", "AID613A1500009", "FHI", "1059.0017", "PLAN INTERNATIONAL USA, INC.", 6106515.0, "2015-10-01", "PLAN", "prime_award_subawards", None, None),
            ("plan-neg", "p6", "AID613A1500009", "FHI", "1059.0017", "PLAN INTERNATIONAL USA, INC.", -4880088.0, "2018-04-04", "PLAN", "prime_award_subawards", None, None),
        ]
        con.executemany("INSERT INTO subawards VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", rows)
        apply_subaward_dedupe(con)
        counted = {
            row[0]: row[1]
            for row in con.execute("SELECT subaward_key, dedupe_status FROM subawards ORDER BY 1").fetchall()
        }
        self.assertEqual(counted["new"], "counted")
        self.assertEqual(counted["old"], "older_revision")
        self.assertEqual(counted["kisumu-early"], "older_revision")
        self.assertEqual({counted["kisumu-a"], counted["kisumu-b"]}, {"counted", "exact_duplicate"})
        self.assertEqual({counted["bac-a"], counted["bac-b"]}, {"counted", "exact_duplicate"})
        self.assertEqual({counted["copy-a"], counted["copy-b"]}, {"counted", "exact_duplicate"})
        self.assertEqual(counted["void"], "excluded")
        self.assertEqual(counted["pact"], "counted")
        self.assertEqual(counted["pact-zero"], "ignored_zero")
        self.assertEqual(counted["plan"], "counted")
        self.assertEqual(counted["plan-neg"], "counted")
        plan = con.execute(
            "SELECT sum(amount) FROM subawards WHERE subaward_key IN ('plan', 'plan-neg') AND counts_in_total"
        ).fetchone()[0]
        self.assertEqual(plan, 6106515.0 - 4880088.0)
        total = con.execute(
            "SELECT sum(amount) FROM subawards WHERE prime_award_id = 'AID615A1600011' AND counts_in_total"
        ).fetchone()[0]
        self.assertEqual(total, 23444620.0)
        howard = con.execute(
            "SELECT sum(amount) FROM subawards WHERE subaward_key IN ('old', 'new') AND counts_in_total"
        ).fetchone()[0]
        self.assertEqual(howard, 250.0)


if __name__ == "__main__":
    unittest.main()
