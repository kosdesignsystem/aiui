import 'dart:ui' as ui;
import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

enum MessageVariant { gray, blur, gradient }
const variantKeys = ['variant-gray', 'variant-blur', 'variant-gradient'];
const variantLabels = ['Серые плашки', 'Блюр', 'Градиент'];
const ink = Color(0xFF212529);
const muted = Color(0x85212529);
const white = Color(0xFFFFFFFF);
const surface = Color(0xFFF7F8FA);
const avatarSurface = Color(0xFFF4F4F5);
// Opaque equivalent of the DS primary icon-button fill over background-secondary.
const controlSurface = Color(0xFFEEF0F2);
const accent = Color(0xFF2A83F2);
const accentSoft = Color(0xFFDDEBFD);
const border = Color(0x1F212529);
const danger = Color(0xFFF22A41);
const statusHeight = 40.0;
const navigationHeight = 48.0;
const compactHeaderHeight = 48.0;
const originalHeaderHeight = 80.0;

class Glyph extends StatelessWidget {
  const Glyph(this.name, {Key? key, this.size = 24, this.width, this.height, this.color = ink}) : super(key: key);
  final String name;
  final double size;
  final double? width, height;
  final Color color;
  @override
  Widget build(BuildContext context) => SvgPicture.asset(
    'assets/svg/$name.svg', width: width ?? size, height: height ?? size,
    colorFilter: ColorFilter.mode(color, BlendMode.srcIn),
    excludeFromSemantics: true,
  );
}

class GlyphButton extends StatelessWidget {
  const GlyphButton(this.glyph, {Key? key, required this.label, required this.onTap, this.size = 44, this.iconSize = 24, this.color = ink, this.background = Colors.transparent}) : super(key: key);
  final String glyph, label;
  final VoidCallback? onTap;
  final double size, iconSize;
  final Color color, background;
  @override
  Widget build(BuildContext context) => Semantics(
    button: true, label: label, enabled: onTap != null,
    child: Tooltip(message: label, child: Material(
      color: background, borderRadius: BorderRadius.circular(size == 52 ? 16 : 12),
      child: InkWell(
        onTap: onTap, borderRadius: BorderRadius.circular(size == 52 ? 16 : 12),
        child: SizedBox(width: size, height: size, child: Center(
          child: Glyph(glyph, size: iconSize, color: onTap == null ? muted : color),
        )),
      ),
    )),
  );
}

class StatusChrome extends StatelessWidget {
  const StatusChrome({Key? key}) : super(key: key);
  @override
  Widget build(BuildContext context) => const SizedBox(height: statusHeight, child: Padding(
    padding: EdgeInsets.only(left: 14, right: 14),
    child: Row(children: [
      DecoratedBox(decoration: BoxDecoration(color: Color(0xFFE2E2E2), shape: BoxShape.circle), child: SizedBox(width: 32, height: 32)),
      SizedBox(width: 6), Text('09:41', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w500)),
      Spacer(), Glyph('status-network', size: 16), SizedBox(width: 6),
      Glyph('status-wifi', size: 16), SizedBox(width: 6),
      ClipRRect(borderRadius: BorderRadius.all(Radius.circular(4)), child: Glyph('status-battery', width: 26, height: 14)),
    ]),
  ));
}

class NavigationChrome extends StatelessWidget {
  const NavigationChrome({Key? key, required this.onBack, required this.onHome, required this.onOverview}) : super(key: key);
  final VoidCallback onBack, onHome, onOverview;
  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: const BoxDecoration(color: surface, borderRadius: BorderRadius.vertical(bottom: Radius.circular(32))),
    child: SizedBox(height: navigationHeight, child: Padding(
      padding: const EdgeInsets.symmetric(horizontal: 30),
      child: Row(children: [
        Expanded(child: Center(child: GlyphButton('nav-back', label: 'Системный назад', onTap: onBack))),
        Expanded(child: Center(child: GlyphButton('nav-home', label: 'Домой', onTap: onHome))),
        Expanded(child: Center(child: GlyphButton('nav-overview', label: 'Обзор', onTap: onOverview))),
      ]),
    )),
  );
}

/// DS View surface. The gray profile clips the scroll viewport on all four
/// corners; overlays share the same child tree but keep a rectangular viewport.
class DsContentPanel extends StatelessWidget {
  const DsContentPanel({Key? key, required this.rounded, required this.child}) : super(key: key);
  final bool rounded;
  final Widget child;
  @override
  Widget build(BuildContext context) => ClipRRect(
    borderRadius: BorderRadius.circular(rounded ? 24 : 0),
    child: ColoredBox(color: white, child: child),
  );
}

/// One bounded backdrop filter per edge; the tint fades toward the content.
/// Only overlay profiles use this widget; gray has no edge effect at all.
class ScrollEdge extends StatelessWidget {
  const ScrollEdge({Key? key, required this.height, required this.variant, this.top = true}) : super(key: key);
  final double height;
  final MessageVariant variant;
  final bool top;
  @override
  Widget build(BuildContext context) {
    if (variant == MessageVariant.gray) return const SizedBox.shrink();
    final reduceTransparency = MediaQuery.of(context).disableAnimations ||
        const bool.fromEnvironment('SMS_DISABLE_BLUR');
    final blur = variant == MessageVariant.blur && !reduceTransparency;
    final colors = blur ? const [Color(0xB3FFFFFF), Color(0xA8FFFFFF), Color(0x00FFFFFF)]
        : const [white, Color(0xE6FFFFFF), Color(0x00FFFFFF)];
    final tint = DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(
      begin: top ? Alignment.topCenter : Alignment.bottomCenter,
      end: top ? Alignment.bottomCenter : Alignment.topCenter,
      colors: colors, stops: const [0, .60, 1],
    )), child: SizedBox(height: height, width: double.infinity));
    return IgnorePointer(child: SizedBox(height: height, child: Stack(
      fit: StackFit.expand,
      children: [
        if (blur)
          // Limit the expensive pass to a small edge strip. No per-row blur.
          ClipRect(child: BackdropFilter(
            filter: ui.ImageFilter.blur(sigmaX: 10, sigmaY: 10),
            child: const SizedBox.expand(),
          )),
        tint,
      ],
    )));
  }
}

class VariantSwitch extends StatelessWidget {
  const VariantSwitch({Key? key, required this.value, required this.onChanged}) : super(key: key);
  final MessageVariant value;
  final ValueChanged<MessageVariant> onChanged;
  @override
  Widget build(BuildContext context) => Material(
    color: surface, elevation: 3, shadowColor: const Color(0x33212529),
    borderRadius: BorderRadius.circular(16),
    child: Padding(padding: const EdgeInsets.all(4), child: Row(
      mainAxisSize: MainAxisSize.min,
      children: List.generate(MessageVariant.values.length, (i) {
        final active = value.index == i;
        return Padding(padding: EdgeInsets.only(left: i == 0 ? 0 : 4), child: Semantics(
          selected: active, button: true, label: variantLabels[i],
          child: Material(
            color: active ? accent : Colors.transparent,
            borderRadius: BorderRadius.circular(12),
            child: InkWell(
              key: ValueKey(variantKeys[i]),
              onTap: () => onChanged(MessageVariant.values[i]),
              borderRadius: BorderRadius.circular(12),
              child: Padding(padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 13),
                child: Text(variantLabels[i], style: TextStyle(fontSize: 13, height: 1.2, fontWeight: FontWeight.w500, color: active ? white : ink))),
            ),
          ),
        ));
      }),
    )),
  );
}

class SmsField extends StatelessWidget {
  const SmsField({Key? key, required this.controller, required this.focus, required this.hint, this.search = false, this.compact = false, this.trailing, this.onChanged, this.onSubmitted, this.onTap, this.label}) : super(key: key);
  final TextEditingController controller;
  final FocusNode focus;
  final String hint;
  final String? label;
  final bool search, compact;
  final Widget? trailing;
  final ValueChanged<String>? onChanged, onSubmitted;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) => AnimatedBuilder(animation: focus, builder: (context, child) {
    return Container(
      height: compact ? 44 : 60,
      padding: EdgeInsets.only(left: compact ? 12 : 16, right: 12),
      decoration: BoxDecoration(color: white, borderRadius: BorderRadius.circular(16), border: Border.all(color: focus.hasFocus ? accent : border)),
      child: Row(children: [
        if (search) ...[const Glyph('search', color: muted, size: 20), const SizedBox(width: 8)],
        Expanded(child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
          if (label != null) Text(label!, style: const TextStyle(fontSize: 12, color: muted, height: 1.1)),
          TextField(
            key: ValueKey(hint), controller: controller, focusNode: focus,
            keyboardType: TextInputType.none, textInputAction: TextInputAction.done,
            maxLines: 1, cursorColor: accent,
            style: TextStyle(color: ink, fontSize: compact ? 16 : 18, height: 1.15),
            decoration: InputDecoration.collapsed(hintText: hint, hintStyle: const TextStyle(color: muted)),
            onChanged: onChanged, onSubmitted: onSubmitted, onTap: onTap,
          ),
        ])),
        if (trailing != null) ...[const SizedBox(width: 8), trailing!],
      ]),
    );
  });
}

class ActionButton extends StatelessWidget {
  const ActionButton(this.label, {Key? key, required this.onTap, this.background = accent, this.color = white}) : super(key: key);
  final String label;
  final VoidCallback? onTap;
  final Color background, color;
  @override
  Widget build(BuildContext context) => Material(
    color: onTap == null ? avatarSurface : background,
    borderRadius: BorderRadius.circular(16),
    child: InkWell(onTap: onTap, borderRadius: BorderRadius.circular(16),
      child: SizedBox(height: 52, child: Center(child: Text(label, style: TextStyle(color: onTap == null ? muted : color, fontSize: 16, fontWeight: FontWeight.w600))))),
  );
}

class PrototypeKeyboard extends StatefulWidget {
  const PrototypeKeyboard({Key? key, required this.onInsert, required this.onClose, required this.onEnter, this.compact = false}) : super(key: key);
  final void Function(String, bool) onInsert;
  final VoidCallback onClose, onEnter;
  final bool compact;
  @override
  State<PrototypeKeyboard> createState() => _PrototypeKeyboardState();
}

class _PrototypeKeyboardState extends State<PrototypeKeyboard> {
  bool english = false, numbers = false, shift = false;
  static const ru = ['йцукенгшщзхъ', 'фывапролджэ', 'ячсмитьбюё'];
  static const en = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  static const numeric = ['1234567890', '@#₽%&-+()', '!?.,:;/"'];
  String get language => english ? 'English' : 'Русский';
  void insert(String letter) {
    widget.onInsert(shift && !numbers ? letter.toUpperCase() : letter, false);
    if (shift) setState(() => shift = false);
  }
  Widget key(String text, VoidCallback tap, {int flex = 4, bool action = false, bool enter = false, double? fontSize}) => Expanded(
    flex: flex,
    child: Padding(padding: const EdgeInsets.symmetric(horizontal: 1.5), child: Material(
      color: enter ? accent : action ? avatarSurface : white,
      borderRadius: BorderRadius.circular(7),
      child: InkWell(onTap: tap, canRequestFocus: false, borderRadius: BorderRadius.circular(7),
        child: SizedBox(height: widget.compact ? 32 : 42, child: Center(
          child: Text(text, maxLines: 1, style: TextStyle(fontSize: fontSize ?? (action ? 15 : 19), color: enter ? white : ink)),
        )),
      ),
    )),
  );
  @override
  Widget build(BuildContext context) {
    final rows = numbers ? numeric : english ? en : ru;
    return ExcludeFocus(child: ColoredBox(color: surface, child: Padding(
      padding: const EdgeInsets.fromLTRB(4, 0, 4, 8),
      child: Column(mainAxisSize: MainAxisSize.min, children: [
        SizedBox(height: 30, child: Padding(padding: const EdgeInsets.symmetric(horizontal: 10), child: Row(children: [
          Text(numbers ? 'Цифры и символы' : language, style: const TextStyle(fontSize: 12, color: muted)),
          const Spacer(), GlyphButton('chevron-down', label: 'Скрыть клавиатуру', onTap: widget.onClose, size: 30, iconSize: 20),
        ]))),
        for (var i = 0; i < rows.length; i++) ...[
          const SizedBox(height: 6),
          Row(children: [
            if (i == 2 && !numbers) key('⇧', () => setState(() => shift = !shift), action: true, flex: 5),
            for (final letter in rows[i].split('')) key(shift && !numbers ? letter.toUpperCase() : letter, () => insert(letter)),
            if (i == 2) key('⌫', () => widget.onInsert('', true), action: true, flex: 5),
          ]),
        ],
        const SizedBox(height: 6),
        Row(children: [
          key(numbers ? 'АБВ' : '123', () => setState(() => numbers = !numbers), action: true, flex: 7),
          key(english ? 'EN' : 'RU', () => setState(() => english = !english), action: true, flex: 5),
          key(language, () => insert(' '), flex: 20, fontSize: 13),
          key('.', () => insert('.')),
          key('↵', widget.onEnter, enter: true, flex: 7),
        ]),
      ]),
    )));
  }
}
