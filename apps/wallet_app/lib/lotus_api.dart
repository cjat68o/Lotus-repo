/// Lotus API client for the simulator backend (apps/backend).
/// Talks to http://localhost:8080 by default and falls back to the
/// local snapshot in [LotusSnapshot] when the backend is not running.
/// Simulator only — no keys, no real money.
library;

import 'dart:convert';
import 'package:http/http.dart' as http;

class LotusState {
  final int balancePetal;
  final int rewardsPoints;
  final int rewardsRatePercent;
  final int cardLimitPetal;
  final bool cardFrozen;
  final int generation;

  const LotusState({
    required this.balancePetal,
    required this.rewardsPoints,
    required this.rewardsRatePercent,
    required this.cardLimitPetal,
    required this.cardFrozen,
    required this.generation,
  });

  factory LotusState.fromJson(Map<String, dynamic> json) {
    final card = json['card'] as Map<String, dynamic>;
    return LotusState(
      balancePetal: json['balancePetal'] as int,
      rewardsPoints: json['rewardsPoints'] as int,
      rewardsRatePercent: json['rewardsRatePercent'] as int,
      cardLimitPetal: card['limitPetal'] as int,
      cardFrozen: card['frozen'] as bool,
      generation: json['generation'] as int,
    );
  }
}

/// Snapshot from the AI app (getLotus, 2026-12-10): 310 PETAL,
//  120 Rewards, 15% rate, card limit 150, generation 9.
class LotusSnapshot {
  static const state = LotusState(
    balancePetal: 310,
    rewardsPoints: 120,
    rewardsRatePercent: 15,
    cardLimitPetal: 150,
    cardFrozen: false,
    generation: 9,
  );
}

class LotusApi {
  final String baseUrl;
  LotusApi({this.baseUrl = 'http://localhost:8080'});

  Future<LotusState> fetchLotus() async {
    final res = await http.get(Uri.parse('$baseUrl/lotus')).timeout(
      const Duration(seconds: 5),
    );
    if (res.statusCode != 200) throw Exception('Lotus backend error: ${res.statusCode}');
    final body = jsonDecode(res.body) as Map<String, dynamic>;
    return LotusState.fromJson(body['lotus'] as Map<String, dynamic>);
  }

  Future<String> concierge() async {
    final res = await http.get(Uri.parse('$baseUrl/lotus/concierge')).timeout(
      const Duration(seconds: 5),
    );
    if (res.statusCode != 200) throw Exception('Lotus backend error: ${res.statusCode}');
    return (jsonDecode(res.body) as Map<String, dynamic>)['answer'] as String;
  }

  Future<void> transfer(int amountPetal, String label) async {
    final res = await http.post(
      Uri.parse('$baseUrl/lotus/transfer'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'amountPetal': amountPetal, 'label': label}),
    );
    if (res.statusCode != 200) {
      throw Exception((jsonDecode(res.body) as Map<String, dynamic>)['error']);
    }
  }

  Future<void> claim(int points) async {
    final res = await http.post(
      Uri.parse('$baseUrl/lotus/claim'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'points': points}),
    );
    if (res.statusCode != 200) {
      throw Exception((jsonDecode(res.body) as Map<String, dynamic>)['error']);
    }
  }
}
