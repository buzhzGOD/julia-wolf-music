import pathlib
import unittest


ROOT = pathlib.Path(__file__).resolve().parents[1]


class WorkflowConfigTests(unittest.TestCase):
    def test_pages_workflows_use_separate_build_deploy_and_rerun_safe_artifact(self):
        for name in ("update-catalog.yml", "deploy.yml"):
            with self.subTest(workflow=name):
                workflow = (ROOT / ".github/workflows" / name).read_text()
                unique = "github-pages-${{ github.run_attempt }}"
                self.assertEqual(workflow.count(unique), 2)
                self.assertIn("deploy:\n    needs: build", workflow)
                self.assertLess(workflow.index("upload-pages-artifact"), workflow.index("deploy-pages"))


if __name__ == "__main__":
    unittest.main()
