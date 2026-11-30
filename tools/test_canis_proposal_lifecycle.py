import tempfile
import unittest
from pathlib import Path

from canis.pets.factory import create_pet
from canis.pets.lifecycle import ProposalError, create_proposal, review_proposal, verify_ledger


class ProposalLifecycleTests(unittest.TestCase):
    def test_create_and_approve_with_human_reviewer(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "proposals.jsonl"
            created = create_proposal(path, create_pet("Nova", "explorer"))
            self.assertEqual(created["state"], "pending_approval")
            approved = review_proposal(path, created["proposal_id"], "approved", "reviewer-01", "Reviewed accessibility and privacy defaults")
            self.assertEqual(approved["version"], 2)
            self.assertEqual(approved["state"], "approved")
            self.assertEqual(len(verify_ledger(path)), 2)

    def test_no_approval_without_reviewer(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "proposals.jsonl"
            created = create_proposal(path, create_pet("Sage", "scholar"))
            with self.assertRaises(ProposalError):
                review_proposal(path, created["proposal_id"], "approved", "", "Looks good")

    def test_no_approval_without_reason(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "proposals.jsonl"
            created = create_proposal(path, create_pet("Ember", "friend"))
            with self.assertRaises(ProposalError):
                review_proposal(path, created["proposal_id"], "approved", "reviewer-01", "")

    def test_terminal_proposal_cannot_be_reapproved(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "proposals.jsonl"
            created = create_proposal(path, create_pet("Aster", "guardian"))
            review_proposal(path, created["proposal_id"], "rejected", "reviewer-01", "Needs revision")
            with self.assertRaises(ProposalError):
                review_proposal(path, created["proposal_id"], "approved", "reviewer-02", "Override")

    def test_privacy_and_autonomy_must_remain_off(self):
        with tempfile.TemporaryDirectory() as directory:
            draft = create_pet("Nova", "explorer")
            object.__setattr__(draft, "memory_consent", True)
            with self.assertRaises(ProposalError):
                create_proposal(Path(directory) / "proposals.jsonl", draft)


if __name__ == "__main__":
    unittest.main()
