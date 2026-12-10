/// Lotus PETAL wallet — Flutter app with PETAL, QR, card simulator, AI.
/// Simulator only: PETAL is a simulator token, the card is a simulator
/// card, partner codes are signed locally. No real money, no chain.
library;

import 'package:flutter/material.dart';
import 'lotus_api.dart';

void main() => runApp(const LotusWalletApp());

class LotusWalletApp extends StatelessWidget {
  const LotusWalletApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Lotus Wallet',
      theme: ThemeData(useMaterial3: true, colorSchemeSeed: Colors.black),
      home: const WalletHome(),
    );
  }
}

class WalletHome extends StatefulWidget {
  const WalletHome({super.key});

  @override
  State<WalletHome> createState() => _WalletHomeState();
}

class _WalletHomeState extends State<WalletHome> {
  final LotusApi _api = LotusApi();
  LotusState _state = LotusSnapshot.state;
  String _aiAnswer = 'Ask Lotus AI — it reads the ledger and suggests one smart next move.';
  String _status = 'Simulator only — no real money.';

  Future<void> _refresh() async {
    try {
      final fresh = await _api.fetchLotus();
      setState(() {
        _state = fresh;
        _status = 'Connected to Lotus Core simulator.';
      });
    } catch (_) {
      setState(() {
        _state = LotusSnapshot.state;
        _status = 'Backend not running — showing the 2026-12-10 snapshot. Run pnpm dev:backend.';
      });
    }
  }

  Future<void> _spend() async {
    try {
      await _api.transfer(40, 'Wallet spend (simulator)');
      await _refresh();
    } catch (e) {
      setState(() => _status = e.toString());
    }
  }

  Future<void> _claim() async {
    try {
      await _api.claim(100);
      await _refresh();
    } catch (e) {
      setState(() => _status = e.toString());
    }
  }

  Future<void> _askAi() async {
    try {
      final answer = await _api.concierge();
      setState(() => _aiAnswer = answer);
    } catch (_) {
      setState(() => _aiAnswer = 'Lotus AI is offline — showing the snapshot instead. '
          'You have ${_state.balancePetal} PETAL and ${_state.rewardsPoints} Rewards points.');
    }
  }

  @override
  void initState() {
    super.initState();
    _refresh();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Lotus Wallet · simulator')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: ListTile(
              title: Text('${_state.balancePetal} PETAL', style: Theme.of(context).textTheme.headlineMedium),
              subtitle: Text('${_state.rewardsPoints} Rewards points · ${_state.rewardsRatePercent}% rate · generation ${_state.generation}'),
            ),
          ),
          Card(
            child: ListTile(
              title: const Text('Lotus card · simulator'),
              subtitle: Text('Limit ${_state.cardLimitPetal} PETAL per spend · ${_state.cardFrozen ? 'frozen' : 'active'}'),
              trailing: const Icon(Icons.credit_card),
            ),
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              Expanded(child: FilledButton(onPressed: _spend, child: const Text('Spend 40 PETAL'))),
              const SizedBox(width: 8),
              Expanded(child: OutlinedButton(onPressed: _claim, child: const Text('Claim 100 pts'))),
            ],
          ),
          const SizedBox(height: 8),
          FilledButton.tonal(onPressed: _askAi, child: const Text('Ask Lotus AI')),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Text(_aiAnswer),
            ),
          ),
          const SizedBox(height: 8),
          Text(_status, style: Theme.of(context).textTheme.bodySmall),
          const SizedBox(height: 8),
          const Text('QR: partner codes are base64 JSON payloads signed by Partner Tools '
              '(packages/tools). Scan one to redeem it in the simulator.'),
        ],
      ),
    );
  }
}
