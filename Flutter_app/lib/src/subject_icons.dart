// Icônes de matière dessinées (drapeaux des langues), identiques à celles du site React. Les autres matières gardent leur
// emoji de generic_data.json.
import 'dart:math' as math;

import 'package:flutter/material.dart';

/// Icône d'une matière, à la taille [size] (hauteur d'une ligne de texte).
class MatiereIcon extends StatelessWidget {
  const MatiereIcon({super.key, required this.matiere, required this.emoji, this.size = 24});

  final String matiere;

  /// Emoji de repli, pour les matières sans dessin.
  final String emoji;
  final double size;

  /// Vrai si la matière a une icône dessinée.
  static bool isDrawn(String matiere) => _flags.containsKey(matiere);

  @override
  Widget build(BuildContext context) {
    final flag = _flags[matiere];
    if (flag != null) {
      return Semantics(
        excludeSemantics: true,
        child: Container(
          width: size * 1.2,
          height: size * 0.8,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(2),
            boxShadow: const [BoxShadow(color: Color(0x260F172A), spreadRadius: 1)],
          ),
          clipBehavior: Clip.antiAlias,
          child: CustomPaint(painter: flag),
        ),
      );
    }
    return Text(emoji, style: TextStyle(fontSize: size));
  }
}

const _flags = <String, CustomPainter>{
  'Anglais': _UnionJackPainter(),
  'Français': _StripesPainter([Color(0xFF002654), Colors.white, Color(0xFFCE1126)], vertical: true),
  'Espagnol': _StripesPainter([Color(0xFFAA151B), Color(0xFFF1BF00), Color(0xFFF1BF00), Color(0xFFAA151B)]),
  'Allemand': _StripesPainter([Colors.black, Color(0xFFDD0000), Color(0xFFFFCE00)]),
};

/// Bandes égales, horizontales ou verticales (l'Espagne : rouge, jaune ×2, rouge).
class _StripesPainter extends CustomPainter {
  const _StripesPainter(this.colors, {this.vertical = false});

  final List<Color> colors;
  final bool vertical;

  @override
  void paint(Canvas canvas, Size size) {
    final n = colors.length;
    for (var i = 0; i < n; i++) {
      final rect = vertical
          ? Rect.fromLTWH(size.width * i / n, 0, size.width / n + 0.5, size.height)
          : Rect.fromLTWH(0, size.height * i / n, size.width, size.height / n + 0.5);
      canvas.drawRect(rect, Paint()..color = colors[i]);
    }
  }

  @override
  bool shouldRepaint(_StripesPainter old) => false;
}

/// Union Jack, dessiné en 60×30 et recadré au format 3:2 (comme en React).
class _UnionJackPainter extends CustomPainter {
  const _UnionJackPainter();

  @override
  void paint(Canvas canvas, Size size) {
    // Échelle « cover » : 60×30 rempli dans la boîte, centré.
    final s = math.max(size.width / 60, size.height / 30);
    canvas.translate((size.width - 60 * s) / 2, (size.height - 30 * s) / 2);
    canvas.scale(s);
    canvas.drawRect(const Rect.fromLTWH(0, 0, 60, 30), Paint()..color = const Color(0xFF012169));
    void line(Offset a, Offset b, Color c, double w) => canvas.drawLine(a, b, Paint()
      ..color = c
      ..strokeWidth = w);
    const white = Colors.white;
    const red = Color(0xFFC8102E);
    line(Offset.zero, const Offset(60, 30), white, 6);
    line(const Offset(60, 0), const Offset(0, 30), white, 6);
    line(Offset.zero, const Offset(60, 30), red, 2);
    line(const Offset(60, 0), const Offset(0, 30), red, 2);
    line(const Offset(30, 0), const Offset(30, 30), white, 10);
    line(const Offset(0, 15), const Offset(60, 15), white, 10);
    line(const Offset(30, 0), const Offset(30, 30), red, 6);
    line(const Offset(0, 15), const Offset(60, 15), red, 6);
  }

  @override
  bool shouldRepaint(_UnionJackPainter old) => false;
}
