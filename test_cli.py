import unittest
from unittest.mock import Mock

from vgenv.cli import run


class Tests(unittest.TestCase):
    def test_quote(self):
        c = Mock()
        c.quote_video.return_value = {
            "price": {"currency": "USD", "amount_micros": 19500}
        }
        run(["estimate", "--count", "100"], c)
        c.create_video.assert_not_called()
        c.create_video.return_value = {"id": "v", "price": {}}
        run(["generate", "--submit", "same-key"], c)
        self.assertEqual(c.create_video.call_args.kwargs["idempotency_key"], "same-key")
