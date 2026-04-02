# ============================================================
# AI Fraud Detection System for Decentralized Lottery
# Detects suspicious wallet behavior using rule-based analysis
# ============================================================

import json
import time
import random
from datetime import datetime, timedelta
from collections import defaultdict

# ─── Simulated Blockchain Data ───────────────────────────────
# In production, this data comes from reading blockchain events
# using Web3.py connected to your deployed contract

def generate_mock_blockchain_data():
    """
    Simulates wallet transaction data from the lottery contract.
    In production, replace this with real Web3.py calls to read
    LotteryEntered events from your smart contract.
    """
    wallets = {
        # Normal players
        "0xf39F...2266": {
            "address": "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
            "entries": [
                {"round": 1, "timestamp": time.time() - 3600},
                {"round": 2, "timestamp": time.time() - 1800},
            ],
            "total_entries": 2,
            "rounds_participated": [1, 2],
            "avg_time_between_entries": 1800,
            "entry_amounts": [0.01, 0.01],
        },
        "0x7099...79C8": {
            "address": "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
            "entries": [
                {"round": 1, "timestamp": time.time() - 7200},
            ],
            "total_entries": 1,
            "rounds_participated": [1],
            "avg_time_between_entries": 0,
            "entry_amounts": [0.01],
        },

        # Suspicious wallets (bots)
        "0xBOT1...1111": {
            "address": "0xBOT111111111111111111111111111111111111",
            "entries": [
                {"round": 1, "timestamp": time.time() - 10},
                {"round": 1, "timestamp": time.time() - 8},
                {"round": 1, "timestamp": time.time() - 6},
                {"round": 1, "timestamp": time.time() - 4},
                {"round": 1, "timestamp": time.time() - 2},
            ],
            "total_entries": 5,
            "rounds_participated": [1],
            "avg_time_between_entries": 2,  # 2 seconds between entries = bot!
            "entry_amounts": [0.01, 0.01, 0.01, 0.01, 0.01],
        },
        "0xBOT2...2222": {
            "address": "0xBOT222222222222222222222222222222222222",
            "entries": [
                {"round": 1, "timestamp": time.time() - 100},
                {"round": 2, "timestamp": time.time() - 90},
                {"round": 3, "timestamp": time.time() - 80},
                {"round": 4, "timestamp": time.time() - 70},
                {"round": 5, "timestamp": time.time() - 60},
            ],
            "total_entries": 5,
            "rounds_participated": [1, 2, 3, 4, 5],
            "avg_time_between_entries": 10,  # enters every round immediately
            "entry_amounts": [0.01, 0.01, 0.01, 0.01, 0.01],
        },
        "0xSUSP...3333": {
            "address": "0xSUSP33333333333333333333333333333333333",
            "entries": [
                {"round": 3, "timestamp": time.time() - 500},
                {"round": 3, "timestamp": time.time() - 499},
            ],
            "total_entries": 2,
            "rounds_participated": [3],
            "avg_time_between_entries": 1,
            "entry_amounts": [0.01, 0.01],
        },
    }
    return wallets


# ─── Fraud Detection Rules ────────────────────────────────────

class FraudDetector:
    """
    Rule-based fraud detection system.
    Each rule assigns a suspicion score (0-100).
    Total score determines if wallet is flagged.
    """

    def __init__(self):
        self.results = {}
        self.flagged_wallets = []
        self.clean_wallets = []

        # Thresholds
        self.BOT_TIME_THRESHOLD = 30      # seconds - entries faster than this = bot
        self.HIGH_FREQUENCY_THRESHOLD = 4  # entries in same round = suspicious
        self.MULTI_ROUND_THRESHOLD = 4     # entered 4+ consecutive rounds = suspicious
        self.FLAG_SCORE_THRESHOLD = 50     # score above this = flagged

    def analyze_wallet(self, wallet_id, wallet_data):
        """Run all fraud detection rules on a single wallet"""
        score = 0
        flags = []
        details = {}

        # ── Rule 1: Speed Check ───────────────────────────────
        # Bots enter very quickly — humans take time to read and confirm
        avg_time = wallet_data["avg_time_between_entries"]
        if avg_time > 0 and avg_time < self.BOT_TIME_THRESHOLD:
            points = min(50, int(30 / avg_time) * 10)
            score += points
            flags.append(f"⚡ Entries too fast ({avg_time:.1f}s avg) — possible bot")
            details["speed_score"] = points
        else:
            details["speed_score"] = 0

        # ── Rule 2: Same-Round Frequency ─────────────────────
        # Multiple entries in same round could indicate Sybil attack
        round_entry_counts = defaultdict(int)
        for entry in wallet_data["entries"]:
            round_entry_counts[entry["round"]] += 1

        max_entries_in_round = max(round_entry_counts.values()) if round_entry_counts else 0
        if max_entries_in_round >= self.HIGH_FREQUENCY_THRESHOLD:
            points = 30
            score += points
            flags.append(f"🔄 {max_entries_in_round} entries in single round — suspicious frequency")
            details["frequency_score"] = points
        else:
            details["frequency_score"] = 0

        # ── Rule 3: Multi-Round Participation Pattern ─────────
        # Entering every single round within seconds suggests automation
        total_rounds = len(wallet_data["rounds_participated"])
        if total_rounds >= self.MULTI_ROUND_THRESHOLD and avg_time < 60:
            points = 25
            score += points
            flags.append(f"📊 Entered {total_rounds} rounds with very short gaps — automated behavior")
            details["multi_round_score"] = points
        else:
            details["multi_round_score"] = 0

        # ── Rule 4: New Wallet High Activity ─────────────────
        # Brand new wallet immediately entering max times = suspicious
        if wallet_data["total_entries"] >= 5:
            points = 20
            score += points
            flags.append("🆕 Max entries reached immediately — possible bot account")
            details["new_wallet_score"] = points
        else:
            details["new_wallet_score"] = 0

        # ── Compile Result ────────────────────────────────────
        is_flagged = score >= self.FLAG_SCORE_THRESHOLD
        risk_level = self.get_risk_level(score)

        result = {
            "wallet": wallet_id,
            "address": wallet_data["address"],
            "suspicion_score": score,
            "risk_level": risk_level,
            "is_flagged": is_flagged,
            "flags": flags,
            "details": details,
            "total_entries": wallet_data["total_entries"],
            "rounds_participated": len(wallet_data["rounds_participated"]),
            "avg_time_between_entries": avg_time,
        }

        if is_flagged:
            self.flagged_wallets.append(wallet_id)
        else:
            self.clean_wallets.append(wallet_id)

        return result

    def get_risk_level(self, score):
        if score >= 80:
            return "🔴 CRITICAL"
        elif score >= 50:
            return "🟠 HIGH"
        elif score >= 25:
            return "🟡 MEDIUM"
        else:
            return "🟢 LOW"

    def analyze_all(self, wallets):
        """Analyze all wallets and generate full report"""
        print("\n" + "="*60)
        print("   🤖 AI FRAUD DETECTION SYSTEM — LOTTERY DAPP")
        print("="*60)
        print(f"   Analyzing {len(wallets)} wallets...\n")

        for wallet_id, wallet_data in wallets.items():
            result = self.analyze_wallet(wallet_id, wallet_data)
            self.results[wallet_id] = result
            self.print_wallet_result(result)

        self.print_summary()
        self.save_report()

    def print_wallet_result(self, result):
        """Print analysis result for one wallet"""
        print(f"  Wallet: {result['wallet']}")
        print(f"  Score:  {result['suspicion_score']}/100  |  Risk: {result['risk_level']}")
        print(f"  Entries: {result['total_entries']}  |  Avg time: {result['avg_time_between_entries']:.1f}s")

        if result["flags"]:
            print("  Flags:")
            for flag in result["flags"]:
                print(f"    → {flag}")

        status = "🚨 FLAGGED" if result["is_flagged"] else "✅ CLEAN"
        print(f"  Status: {status}")
        print("-"*60)

    def print_summary(self):
        """Print overall summary"""
        total = len(self.results)
        flagged = len(self.flagged_wallets)
        clean = len(self.clean_wallets)

        print("\n" + "="*60)
        print("   📊 FRAUD DETECTION SUMMARY")
        print("="*60)
        print(f"   Total wallets analyzed : {total}")
        print(f"   ✅ Clean wallets        : {clean}")
        print(f"   🚨 Flagged wallets      : {flagged}")
        print(f"   Flag rate               : {(flagged/total*100):.1f}%")

        if self.flagged_wallets:
            print("\n   🚨 Flagged wallet addresses:")
            for w in self.flagged_wallets:
                score = self.results[w]["suspicion_score"]
                level = self.results[w]["risk_level"]
                print(f"     • {w}  Score: {score}  {level}")

        print("="*60)

    def save_report(self):
        """Save results to JSON for frontend dashboard"""
        report = {
            "generated_at": datetime.now().isoformat(),
            "summary": {
                "total_wallets": len(self.results),
                "flagged_count": len(self.flagged_wallets),
                "clean_count": len(self.clean_wallets),
                "flag_rate": len(self.flagged_wallets) / len(self.results) * 100
            },
            "flagged_wallets": self.flagged_wallets,
            "wallet_results": self.results
        }

        with open("fraud_report.json", "w") as f:
            json.dump(report, f, indent=2)

        print(f"\n   📄 Full report saved to fraud_report.json")
        print("   This report can be loaded by the frontend dashboard!\n")


# ─── Main ─────────────────────────────────────────────────────
if __name__ == "__main__":
    # Load simulated blockchain data
    wallet_data = generate_mock_blockchain_data()

    # Run fraud detection
    detector = FraudDetector()
    detector.analyze_all(wallet_data)