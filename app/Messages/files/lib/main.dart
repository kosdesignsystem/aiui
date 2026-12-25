import 'dart:ui' show PointerDeviceKind;
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'chrome.dart';
import 'model.dart';

void main() => runApp(const MessagesApplication());

class MessagesApplication extends StatelessWidget {
  const MessagesApplication({Key? key, this.previewFrame = kIsWeb, this.systemChrome = const bool.fromEnvironment('SMS_DEMO_CHROME', defaultValue: true)}) : super(key: key);
  final bool previewFrame, systemChrome;
  @override
  Widget build(BuildContext context) => MaterialApp(
    title: 'Сообщения',
    debugShowCheckedModeBanner: false,
    scrollBehavior: const _MouseScroll(),
    theme: ThemeData(
      useMaterial3: false, fontFamily: 'Kaspersky Sans Text',
      scaffoldBackgroundColor: white, primaryColor: accent,
      colorScheme: const ColorScheme.light(primary: accent, surface: white, onSurface: ink),
      textTheme: ThemeData.light().textTheme.apply(fontFamily: 'Kaspersky Sans Text', bodyColor: ink, displayColor: ink),
      splashFactory: NoSplash.splashFactory,
    ),
    home: Scaffold(
      backgroundColor: const Color(0xFFEEEEEE), resizeToAvoidBottomInset: false,
      body: LayoutBuilder(builder: (context, constraints) {
        final screen = MessagesScreen(systemChrome: systemChrome);
        if (!previewFrame) return systemChrome ? screen : SafeArea(child: screen);
        if (constraints.maxWidth <= 500) return screen;
        return Center(child: FittedBox(
          fit: BoxFit.contain,
          child: SizedBox(width: 360, height: 800,
            child: ClipRRect(borderRadius: BorderRadius.circular(32), child: screen)),
        ));
      }),
    ),
  );
}

class _MouseScroll extends MaterialScrollBehavior {
  const _MouseScroll();
  @override
  Set<PointerDeviceKind> get dragDevices => const {
    PointerDeviceKind.touch, PointerDeviceKind.mouse, PointerDeviceKind.trackpad,
    PointerDeviceKind.stylus, PointerDeviceKind.invertedStylus,
  };
  @override
  Widget buildScrollbar(BuildContext context, Widget child, ScrollableDetails details) => child;
}

enum _Page { inbox, chat, compose }
enum _Sheet { menu, deleteThreads, deleteMessages, deleteChat, block, contact, overview }

class MessagesScreen extends StatefulWidget {
  const MessagesScreen({Key? key, this.systemChrome = true}) : super(key: key);
  final bool systemChrome;
  @override
  State<MessagesScreen> createState() => _MessagesScreenState();
}

class _MessagesScreenState extends State<MessagesScreen> {
  final List<SmsThread> threads = initialThreads();
  final inboxScroll = ScrollController(), chatScroll = ScrollController(), composeScroll = ScrollController();
  final inboxQuery = TextEditingController(), chatQuery = TextEditingController();
  final draft = TextEditingController(), recipient = TextEditingController(), contactName = TextEditingController();
  final inboxFocus = FocusNode(), chatSearchFocus = FocusNode(), draftFocus = FocusNode(), recipientFocus = FocusNode(), contactFocus = FocusNode();
  MessageVariant variant = MessageVariant.gray;
  _Page page = _Page.inbox;
  _Sheet? sheet;
  SmsThread? current;
  final Set<String> selected = {};
  bool selecting = false, searching = false;
  TextEditingController? keyboardTarget;
  FocusNode? keyboardFocus;
  String? notice;
  int serial = 0;
  double get status => widget.systemChrome ? statusHeight : 0;
  bool get edgeMode => variant != MessageVariant.gray;
  double get headerHeight => edgeMode ? compactHeaderHeight : originalHeaderHeight;
  double get chatTop => status + headerHeight;
  bool get keyboardOpen => keyboardTarget != null;

  @override
  void initState() {
    super.initState();
    for (final c in [inboxQuery, chatQuery, draft, recipient, contactName]) {
      c.addListener(_inputChanged);
    }
  }
  void _inputChanged() { if (mounted) setState(() {}); }
  @override
  void dispose() {
    for (final c in [inboxQuery, chatQuery, draft, recipient, contactName]) { c.removeListener(_inputChanged); c.dispose(); }
    for (final f in [inboxFocus, chatSearchFocus, draftFocus, recipientFocus, contactFocus]) { f.dispose(); }
    inboxScroll.dispose(); chatScroll.dispose(); composeScroll.dispose();
    super.dispose();
  }

  void showKeyboard(TextEditingController controller, FocusNode focus) {
    setState(() { keyboardTarget = controller; keyboardFocus = focus; });
    focus.requestFocus();
  }
  void hideKeyboard() {
    keyboardFocus?.unfocus();
    setState(() { keyboardTarget = null; keyboardFocus = null; });
  }
  void insertKey(String value, bool backspace) {
    final c = keyboardTarget;
    if (c == null) return;
    final s = c.selection;
    var start = s.isValid ? s.start : c.text.length;
    final end = s.isValid ? s.end : start;
    // Keep UTF-16 surrogate pairs intact.
    if (backspace && start == end && start > 0) {
      start--;
      if (start > 0 && c.text.codeUnitAt(start) >= 0xDC00 && c.text.codeUnitAt(start) <= 0xDFFF) start--;
    }
    final text = c.text.replaceRange(start, end, value);
    c.value = TextEditingValue(text: text, selection: TextSelection.collapsed(offset: start + value.length));
  }
  void enterKey() {
    if (keyboardTarget == draft && page == _Page.chat) {
      send();
    } else if (keyboardTarget == draft && page == _Page.compose) {
      submitCompose();
    } else if (keyboardTarget == contactName) {
      saveContact();
    } else if (keyboardTarget == recipient) {
      showKeyboard(draft, draftFocus);
    } else {
      hideKeyboard();
    }
  }
  void openChat(SmsThread t) {
    hideKeyboard();
    draft.clear(); chatQuery.clear();
    setState(() {
      current = t; t.unread = 0; page = _Page.chat;
      selecting = false; searching = false; selected.clear(); sheet = null;
    });
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted && page == _Page.chat && chatScroll.hasClients) chatScroll.jumpTo(0);
    });
  }
  void home() {
    hideKeyboard();
    setState(() {
      page = _Page.inbox; current = null; sheet = null;
      selecting = false; searching = false; selected.clear();
    });
  }
  void back() {
    if (keyboardOpen) { hideKeyboard(); return; }
    if (sheet != null) { setState(() => sheet = null); return; }
    if (selecting) { setState(() { selecting = false; selected.clear(); }); return; }
    if (searching) { chatQuery.clear(); setState(() => searching = false); return; }
    if (page != _Page.inbox) home();
  }
  void showSheet(_Sheet value) {
    hideKeyboard(); setState(() => sheet = value);
  }
  void select(String id) {
    hideKeyboard();
    setState(() {
      selecting = true; searching = false; chatQuery.clear();
      if (!selected.add(id)) selected.remove(id);
    });
  }
  void toggleAll(Iterable<String> ids) {
    final all = ids.toSet();
    setState(() {
      if (selected.containsAll(all)) { selected.clear(); } else { selected.addAll(all); }
    });
  }
  void openCompose([String text = '']) {
    hideKeyboard(); recipient.clear(); draft.text = text;
    setState(() { page = _Page.compose; sheet = null; selecting = false; selected.clear(); searching = false; });
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted && page == _Page.compose) showKeyboard(recipient, recipientFocus);
    });
  }
  void forward() {
    final body = page == _Page.chat
      ? current!.messages.where((m) => selected.contains(m.id)).map((m) => m.text).join('\n')
      : threads.where((t) => selected.contains(t.id)).map((t) => t.lastText).where((s) => s.isNotEmpty).join('\n');
    openCompose(body);
  }
  bool matches(String text, String query) => text.toLowerCase().contains(query.trim().toLowerCase());
  String digits(String value) => value.replaceAll(RegExp(r'\D'), '');
  String initials(String value) => value.trim().split(RegExp(r'\s+')).where((s) => s.isNotEmpty).take(2).map((s) => s[0].toUpperCase()).join();
  String get now {
    final t = DateTime.now();
    return '${t.hour.toString().padLeft(2, '0')}:${t.minute.toString().padLeft(2, '0')}';
  }
  void addMessage(SmsThread t, String text) {
    if (text.trim().isEmpty || t.blocked) return;
    final time = now;
    t.messages.add(Sms('new-${++serial}', text.trim(), 'out', time));
    t.unread = 0; t.time = time;
    threads.remove(t); threads.insert(0, t);
  }
  void send() {
    if (current == null || draft.text.trim().isEmpty || current!.blocked) return;
    setState(() { addMessage(current!, draft.text); draft.clear(); });
    WidgetsBinding.instance.addPostFrameCallback((_) { if (mounted && chatScroll.hasClients) chatScroll.jumpTo(0); });
  }
  void submitCompose() {
    final who = recipient.text.trim();
    if (who.isEmpty) return;
    final number = digits(who);
    SmsThread? match;
    for (final t in threads) {
      if (t.name.toLowerCase() == who.toLowerCase() || (number.length >= 7 && digits(t.number ?? t.name) == number)) { match = t; break; }
    }
    final isNumber = RegExp(r'^[+\d\s()-]+$').hasMatch(who);
    final t = match ?? SmsThread(id: 'thread-${++serial}', name: who, number: isNumber ? who : null, initials: isNumber ? null : initials(who), time: '', unread: 0, messages: []);
    if (!threads.contains(t)) threads.insert(0, t);
    addMessage(t, draft.text);
    openChat(t);
  }
  void saveContact() {
    final t = current, name = contactName.text.trim();
    if (t == null || name.isEmpty) return;
    hideKeyboard();
    setState(() { t.number ??= t.name; t.name = name; t.initials = initials(name); sheet = null; });
  }
  void confirm() {
    hideKeyboard();
    switch (sheet) {
      case _Sheet.deleteThreads:
        setState(() { threads.removeWhere((t) => selected.contains(t.id)); selected.clear(); selecting = false; sheet = null; });
        break;
      case _Sheet.deleteMessages:
        setState(() { current?.messages.removeWhere((m) => selected.contains(m.id)); selected.clear(); selecting = false; sheet = null; });
        break;
      case _Sheet.deleteChat:
        threads.remove(current); home(); break;
      case _Sheet.block:
        setState(() { if (current != null) current!.blocked = !current!.blocked; sheet = null; }); break;
      default: setState(() => sheet = null);
    }
  }
  Future<void> callNotice() async {
    setState(() => notice = 'Звонки недоступны в демо-приложении');
    await Future<void>.delayed(const Duration(milliseconds: 2800));
    if (mounted) setState(() => notice = null);
  }

  Widget field(TextEditingController controller, FocusNode focus, String hint, {bool search = false, bool compact = false, Widget? trailing, String? label}) => SmsField(
    controller: controller, focus: focus, hint: hint, search: search, compact: compact, trailing: trailing, label: label,
    onTap: () => showKeyboard(controller, focus), onSubmitted: (_) => enterKey(),
  );

  Widget selectionBar(Iterable<String> ids) => Container(
    height: 56,
    padding: const EdgeInsets.only(left: 24, right: 14),
    decoration: BoxDecoration(color: accent, borderRadius: BorderRadius.circular(16)),
    child: Row(children: [
      Expanded(child: Text('Выбрано: ${selected.length}', style: const TextStyle(color: white, fontSize: 18, fontWeight: FontWeight.w500))),
      GlyphButton('done-all', label: 'Выбрать все', onTap: () => toggleAll(ids), color: white),
      GlyphButton('close', label: 'Выйти из режима выбора', onTap: () { setState(() { selecting = false; selected.clear(); }); }, color: white),
    ]),
  );
  Widget actions(VoidCallback delete) => Padding(padding: const EdgeInsets.all(8), child: Row(children: [
    Expanded(child: ActionButton('Удалить', onTap: selected.isEmpty ? null : delete, background: const Color(0xFFF8DDE1), color: danger)),
    const SizedBox(width: 8),
    Expanded(child: ActionButton('Переслать', onTap: selected.isEmpty ? null : forward, background: accentSoft, color: accent)),
  ]));

  Widget avatar(SmsThread t) => Container(
    width: 44, height: 44, decoration: BoxDecoration(color: avatarSurface, borderRadius: BorderRadius.circular(12)),
    child: Center(child: t.initials == null || t.initials!.isEmpty
      ? const Glyph('persone', size: 22)
      : Text(t.initials!, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w400))),
  );
  Widget threadRow(SmsThread t, {bool contact = false}) {
    final active = !contact && selected.contains(t.id);
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: Material(
        color: active ? accentSoft : Colors.transparent,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16), side: BorderSide(color: active ? const Color(0x662A83F2) : Colors.transparent)),
        child: InkWell(
          key: ValueKey('thread-${t.id}'),
          borderRadius: BorderRadius.circular(16),
          onTap: () {
            if (contact) { recipient.text = t.number ?? t.name; showKeyboard(draft, draftFocus); }
            else if (selecting) { select(t.id); }
            else { openChat(t); }
          },
          onLongPress: contact ? null : () => select(t.id),
          child: ConstrainedBox(
            constraints: BoxConstraints(minHeight: contact ? 62 : 80),
            child: Padding(padding: const EdgeInsets.only(top: 4, bottom: 12), child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                avatar(t), const SizedBox(width: 12),
                Expanded(child: Padding(padding: const EdgeInsets.only(top: 1), child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(t.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 18, height: 1.24)),
                    if (!contact) ...[
                      const SizedBox(height: 2),
                      Text(t.lastText, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 14, height: 20 / 14, color: muted)),
                    ],
                  ],
                ))),
                if (!contact) ...[
                  const SizedBox(width: 8),
                  Visibility(visible: !active, maintainAnimation: true, maintainState: true, maintainSize: true,
                    child: SizedBox(width: 40, child: Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
                      Text(t.time, style: const TextStyle(fontSize: 14, color: muted)),
                      if (t.unread > 0) ...[
                        const SizedBox(height: 8),
                        Container(constraints: const BoxConstraints(minWidth: 22), height: 20,
                          padding: const EdgeInsets.symmetric(horizontal: 5), decoration: BoxDecoration(color: accent, borderRadius: BorderRadius.circular(8)),
                          child: Center(widthFactor: 1, child: Text('${t.unread}', style: const TextStyle(color: white, fontSize: 14, fontWeight: FontWeight.w500)))),
                      ],
                    ]))),
                ],
              ],
            )),
          ),
        ),
      ),
    );
  }

  Widget inboxHeading() => Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
    Padding(padding: EdgeInsets.fromLTRB(24, edgeMode ? 32 : 40, 24, 16), child: Text('Сообщения', style: TextStyle(fontSize: 40, fontWeight: FontWeight.w600, height: edgeMode ? 1.1 : 1))),
    if (selecting) selectionBar(threads.map((t) => t.id))
    else Padding(padding: const EdgeInsets.fromLTRB(12, 4, 12, 12), child: field(inboxQuery, inboxFocus, 'Поиск', search: true,
      trailing: inboxQuery.text.isNotEmpty ? GlyphButton('close', label: 'Очистить поиск', size: 32, onTap: inboxQuery.clear) : null)),
  ]);

  Widget inbox() {
    final results = threads.where((t) => selecting || [t.name, t.number ?? '', t.lastText].any((v) => matches(v, inboxQuery.text))).toList();
    // If gray, the heading is a fixed sibling. In the other profiles it scrolls.
    final fixedHeadingHeight = selecting ? 152.0 : 172.0;
    return Stack(fit: StackFit.expand, children: [
      ColoredBox(color: edgeMode ? white : surface),
      Positioned.fill(top: edgeMode ? 0 : status + fixedHeadingHeight,
        bottom: !edgeMode && selecting ? 68 : 0,
        child: DsContentPanel(
          key: const ValueKey('inbox-content-panel'), rounded: !edgeMode,
          child: CustomScrollView(
            key: const ValueKey('inbox-scroll'), controller: inboxScroll,
            slivers: [
              if (edgeMode) SliverToBoxAdapter(child: Padding(padding: EdgeInsets.only(top: status), child: inboxHeading())),
              const SliverToBoxAdapter(child: SizedBox(height: 20)),
              if (results.isEmpty) SliverToBoxAdapter(child: Padding(padding: const EdgeInsets.all(32), child: Center(child: Text(inboxQuery.text.isEmpty ? 'Нет сообщений' : 'Ничего не найдено', style: const TextStyle(color: muted, fontSize: 16))))),
              SliverList(delegate: SliverChildBuilderDelegate((context, i) => threadRow(results[i]), childCount: results.length)),
              SliverToBoxAdapter(child: SizedBox(height: edgeMode ? 100 : selecting ? 12 : 80)),
            ],
          ),
        )),
      if (edgeMode) Positioned(top: 0, left: 0, right: 0, child: ScrollEdge(height: status + 42, variant: variant)),
      if (!edgeMode) Positioned(top: status, left: 0, right: 0, child: inboxHeading()),
      if (selecting) ...[
        if (edgeMode) Positioned(bottom: 0, left: 0, right: 0, child: ScrollEdge(height: 100, variant: variant, top: false)),
        Positioned(bottom: 0, left: 0, right: 0, child: actions(() => showSheet(_Sheet.deleteThreads))),
      ] else Positioned(right: 16, bottom: 16, child: DecoratedBox(
        decoration: BoxDecoration(borderRadius: BorderRadius.circular(16), boxShadow: const [BoxShadow(color: Color(0x332A83F2), blurRadius: 12, offset: Offset(0, 5))]),
        child: GlyphButton('add', label: 'Новое сообщение', size: 52, color: white, background: accent, onTap: () => openCompose()),
      )),
    ]);
  }

  Widget chatHeader(SmsThread t) => Container(
    key: const ValueKey('chat-header'), height: headerHeight,
    color: edgeMode ? Colors.transparent : surface,
    padding: edgeMode ? const EdgeInsets.symmetric(horizontal: 10) : const EdgeInsets.only(left: 16, right: 6),
    child: Row(children: [
      GlyphButton('chevron-left', label: 'Назад', onTap: back, background: edgeMode ? Colors.transparent : controlSurface),
      if (!edgeMode) const SizedBox(width: 16),
      if (searching)
        Expanded(child: field(chatQuery, chatSearchFocus, 'Поиск в диалоге', search: true, compact: edgeMode,
          trailing: chatQuery.text.isNotEmpty ? GlyphButton('close', label: 'Очистить поиск', size: 32, onTap: chatQuery.clear) : null))
      else ...[
        Expanded(child: GestureDetector(onTap: () => showSheet(_Sheet.menu), behavior: HitTestBehavior.opaque,
          child: Padding(padding: const EdgeInsets.symmetric(vertical: 8), child: Text(t.name, maxLines: 1, overflow: TextOverflow.ellipsis,
            style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w500))))),
        GlyphButton('phone-outline', label: 'Позвонить', onTap: callNotice),
        GlyphButton('search', label: 'Поиск в диалоге', onTap: () {
          hideKeyboard(); setState(() => searching = true);
          WidgetsBinding.instance.addPostFrameCallback((_) { if (mounted && searching) showKeyboard(chatQuery, chatSearchFocus); });
        }),
      ],
    ]),
  );

  Widget bubble(Sms m, bool newDay) {
    final active = selected.contains(m.id);
    return Column(crossAxisAlignment: m.outgoing ? CrossAxisAlignment.end : CrossAxisAlignment.start, children: [
      if (newDay) Center(child: Padding(padding: const EdgeInsets.only(top: 8, bottom: 10), child: Text(m.date, style: const TextStyle(fontSize: 14, color: muted)))),
      LayoutBuilder(builder: (context, box) => ConstrainedBox(
        constraints: BoxConstraints(maxWidth: box.maxWidth * .854),
        child: Material(
          color: m.outgoing ? accent : surface,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.only(topLeft: const Radius.circular(16), topRight: const Radius.circular(16), bottomLeft: Radius.circular(m.outgoing ? 16 : 3), bottomRight: Radius.circular(m.outgoing ? 3 : 16)),
            side: BorderSide(color: active ? const Color(0xFF82B9F7) : Colors.transparent, width: active ? 2 : 0),
          ),
          child: InkWell(
            key: ValueKey('message-${m.id}'),
            onTap: selecting ? () => select(m.id) : null,
            onLongPress: () => select(m.id),
            child: Padding(padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              child: Text(m.text, style: TextStyle(color: m.outgoing ? white : ink, fontSize: 16, height: 1.25))),
          ),
        ),
      )),
      if (m.time.isNotEmpty)
        Padding(padding: const EdgeInsets.only(top: 6, bottom: 10), child: Text(m.time, style: const TextStyle(fontSize: 14, color: muted, height: 18/14))),
      const SizedBox(height: 4),
    ]);
  }
  Widget chat() {
    final t = current!;
    final results = t.messages.where((m) => matches(m.text, chatQuery.text)).toList();
    final selectedHeight = selecting ? 64.0 : 0.0;
    final grayFooterHeight = selecting ? 68.0 : t.blocked ? 100.0 : 72.0;
    return Stack(fit: StackFit.expand, children: [
      ColoredBox(color: edgeMode ? white : surface),
      Positioned.fill(
        top: edgeMode ? 0 : chatTop + selectedHeight,
        bottom: edgeMode ? 0 : grayFooterHeight,
        child: DsContentPanel(key: const ValueKey('chat-content-panel'), rounded: !edgeMode,
          child: results.isEmpty ? Center(child: Text(searching ? 'Ничего не найдено' : 'Нет сообщений', style: const TextStyle(color: muted)))
          : ListView.builder(
            key: const ValueKey('chat-scroll'), controller: chatScroll, reverse: true,
            padding: EdgeInsets.fromLTRB(16, (edgeMode ? chatTop + selectedHeight : 0) + 10, 16, edgeMode ? (t.blocked ? 108 : 96) : 8),
            itemCount: results.length,
            itemBuilder: (context, i) {
              final j = results.length - 1 - i;
              return bubble(results[j], j == 0 || results[j-1].date != results[j].date);
            },
          ),
        ),
      ),
      if (edgeMode) ...[
        Positioned(top: 0, left: 0, right: 0, child: ScrollEdge(height: chatTop, variant: variant)),
        Positioned(bottom: 0, left: 0, right: 0, child: ScrollEdge(height: 108, variant: variant, top: false)),
      ],
      Positioned(top: status, left: 0, right: 0, child: chatHeader(t)),
      if (selecting) Positioned(top: chatTop, left: 8, right: 8, child: selectionBar(t.messages.map((m) => m.id))),
      if (selecting) Positioned(bottom: 0, left: 0, right: 0, child: actions(() => showSheet(_Sheet.deleteMessages)))
      else if (t.blocked) Positioned(bottom: 0, left: 12, right: 12, child: Column(children: [
        const Text('Контакт заблокирован', style: TextStyle(color: muted, fontSize: 14)),
        const SizedBox(height: 8),
        ActionButton('Разблокировать', background: accentSoft, color: accent, onTap: () => setState(() => t.blocked = false)),
        const SizedBox(height: 12),
      ]))
      else Positioned(bottom: edgeMode ? 12 : 0, left: 12, right: 12, child: field(draft, draftFocus, 'Сообщение',
        trailing: draft.text.trim().isEmpty ? null : GlyphButton('send', label: 'Отправить', size: 32, iconSize: 20, color: white, background: accent, onTap: send))),
      if (notice != null) Positioned(left: 12, right: 12, bottom: 86, child: Material(
        color: surface, borderRadius: BorderRadius.circular(12), child: Padding(padding: const EdgeInsets.all(12), child: Text(notice!, textAlign: TextAlign.center)))),
    ]);
  }

  Widget composeHeading() => Column(mainAxisSize: MainAxisSize.min, children: [
    Padding(padding: const EdgeInsets.fromLTRB(24, 20, 10, 12), child: Row(children: [
      const Expanded(child: Text('Новое сообщение', style: TextStyle(fontSize: 32, height: 1.125, fontWeight: FontWeight.w600))),
      GlyphButton('close', label: 'Закрыть', onTap: home),
    ])),
    Padding(padding: const EdgeInsets.fromLTRB(12, 0, 12, 12), child: Column(children: [
      field(recipient, recipientFocus, 'Имя или номер', label: 'Кому'),
      const SizedBox(height: 8), field(draft, draftFocus, 'Сообщение'),
    ])),
  ]);
  Widget compose() {
    final contacts = threads.where((t) => !t.blocked && (matches(t.name, recipient.text) || matches(t.number ?? '', recipient.text))).toList();
    // Gray keeps the fields pinned when there is space. On a short keyboard viewport
    // fields stay scrollable instead of clipping; the two edge variants always scroll.
    return Stack(fit: StackFit.expand, children: [
      ColoredBox(color: edgeMode ? white : surface),
      Positioned.fill(top: edgeMode ? 0 : status, bottom: edgeMode ? 0 : 68, child:
        LayoutBuilder(builder: (context, box) {
          final pinned = !edgeMode && box.maxHeight >= 380;
          return Column(children: [
            if (pinned) composeHeading(),
            Expanded(key: const ValueKey('compose-scroll-container'), child: DsContentPanel(
              key: const ValueKey('compose-content-panel'), rounded: !edgeMode,
              child: CustomScrollView(controller: composeScroll, slivers: [
              if (!pinned) SliverToBoxAdapter(child: Padding(padding: EdgeInsets.only(top: edgeMode ? status : 0), child: composeHeading())),
              const SliverToBoxAdapter(child: Padding(padding: EdgeInsets.fromLTRB(24, 8, 24, 12), child: Text('Контакты', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w500)))),
              SliverList(delegate: SliverChildBuilderDelegate((context, i) => threadRow(contacts[i], contact: true), childCount: contacts.length)),
              SliverToBoxAdapter(child: SizedBox(height: edgeMode ? 84 : 12)),
            ]))),
          ]);
        }),
      ),
      if (edgeMode) ...[
        Positioned(top: 0, left: 0, right: 0, child: ScrollEdge(height: status + 42, variant: variant)),
        Positioned(bottom: 0, left: 0, right: 0, child: ScrollEdge(height: 96, variant: variant, top: false)),
      ],
      Positioned(left: 8, right: 8, bottom: 8, child: ActionButton(draft.text.trim().isEmpty ? 'Открыть диалог' : 'Отправить', onTap: recipient.text.trim().isEmpty ? null : submitCompose)),
    ]);
  }

  Widget menuRow(String title, String glyph, VoidCallback tap, {bool destructive = false}) => Material(
    color: Colors.transparent, child: InkWell(onTap: tap, borderRadius: BorderRadius.circular(12), child: SizedBox(height: 60, child: Row(children: [
      Container(width: 44, height: 44, decoration: BoxDecoration(color: avatarSurface, borderRadius: BorderRadius.circular(12)), child: Center(child: Glyph(glyph, color: destructive ? danger : ink))),
      const SizedBox(width: 12), Expanded(child: Text(title, style: TextStyle(fontSize: 18, color: destructive ? danger : ink))),
    ]))),
  );
  String sheetTitle() {
    switch (sheet) {
      case _Sheet.menu: return current?.name ?? '';
      case _Sheet.contact: return 'Добавить контакт';
      case _Sheet.deleteThreads: return 'Удалить выбранные диалоги?';
      case _Sheet.deleteMessages: return 'Удалить выбранные сообщения?';
      case _Sheet.deleteChat: return 'Удалить диалог?';
      case _Sheet.block: return current?.blocked == true ? 'Разблокировать контакт?' : 'Заблокировать контакт?';
      case _Sheet.overview: return 'Сообщения';
      default: return '';
    }
  }
  Widget keyboard({bool compact = false}) => PrototypeKeyboard(onInsert: insertKey, onClose: hideKeyboard, onEnter: enterKey, compact: compact);
  Widget sheetContent(double maxHeight) {
    final menu = sheet == _Sheet.menu;
    final contact = sheet == _Sheet.contact;
    final overview = sheet == _Sheet.overview;
    return SafeArea(top: false, bottom: false, child: Material(
      color: white, borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
      child: ConstrainedBox(constraints: BoxConstraints(maxHeight: maxHeight), child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 12),
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Row(children: [
            if (menu || overview) ...[Image.asset('assets/app_icons/sms.png', width: 44, height: 44), const SizedBox(width: 8)],
            Expanded(child: Text(sheetTitle(), style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w500))),
            GlyphButton('close', label: 'Закрыть меню', onTap: () { hideKeyboard(); setState(() => sheet = null); }),
          ]),
          const SizedBox(height: 12),
          if (menu) ...[
            menuRow('Добавить контакт', 'persone-add-outline', () {
              contactName.text = current!.initials == null ? '' : current!.name;
              setState(() => sheet = _Sheet.contact);
            }),
            menuRow('Выбрать сообщение', 'status-done-outline', () => setState(() { sheet = null; selecting = true; selected.clear(); })),
            menuRow('Удалить диалог', 'delete-outline', () => setState(() => sheet = _Sheet.deleteChat)),
            menuRow(current!.blocked ? 'Разблокировать' : 'Заблокировать', 'block', () => setState(() => sheet = _Sheet.block), destructive: !current!.blocked),
          ] else if (contact) ...[
            field(contactName, contactFocus, 'Имя контакта', label: 'Имя'),
            const SizedBox(height: 16),
            Row(children: [
              Expanded(child: ActionButton('Отмена', background: surface, color: ink, onTap: () { hideKeyboard(); setState(() => sheet = null); })),
              const SizedBox(width: 8),
              Expanded(child: ActionButton('Сохранить', onTap: contactName.text.trim().isEmpty ? null : saveContact)),
            ]),
            if (keyboardOpen) keyboard(compact: maxHeight < 440),
          ] else if (overview) ActionButton('Вернуться к сообщениям', onTap: () => setState(() => sheet = null))
          else ...[
            Text(sheet == _Sheet.block ? (current?.blocked == true ? 'Вы снова сможете отправлять сообщения.' : 'Отправка сообщений будет недоступна.') : 'Действие нельзя отменить.', style: const TextStyle(color: muted, fontSize: 16)),
            const SizedBox(height: 16),
            Row(children: [
              Expanded(child: ActionButton('Отмена', onTap: () => setState(() => sheet = null), background: surface, color: ink)),
              const SizedBox(width: 8),
              Expanded(child: ActionButton(sheet == _Sheet.block ? (current?.blocked == true ? 'Разблокировать' : 'Заблокировать') : 'Удалить', onTap: confirm, background: danger)),
            ]),
          ],
        ]),
      )),
    ));
  }

  @override
  Widget build(BuildContext context) => PopScope(
    canPop: false,
    onPopInvokedWithResult: (didPop, result) { if (!didPop) back(); },
    child: Material(color: surface, child: LayoutBuilder(builder: (context, viewport) {
      final keyVisible = keyboardOpen && sheet == null;
      final narrowHeight = viewport.maxHeight < 650;
      return Stack(fit: StackFit.expand, children: [
        Column(children: [
          Expanded(child: ClipRRect(
            // Content and navbar are distinct surfaces with rounded lower corners.
            borderRadius: BorderRadius.vertical(bottom: Radius.circular(edgeMode && !keyVisible ? 24 : 0)),
            child: LayoutBuilder(builder: (context, size) {
              // Switcher floats within available content, not on the header, nav or keyboard.
              final topSafe = page == _Page.chat ? chatTop + (selecting ? 64 : 0) : status + (page == _Page.compose ? 246 : 174);
              final bottomSafe = page == _Page.inbox && !selecting ? 78.0 : 82.0;
              final available = size.maxHeight - topSafe - bottomSafe;
              return Stack(fit: StackFit.expand, children: [
                if (page == _Page.inbox) inbox() else if (page == _Page.chat) chat() else compose(),
                if (widget.systemChrome) const Positioned(top: 0, left: 0, right: 0, child: IgnorePointer(child: StatusChrome())),
                if (available >= 44)
                  Positioned(top: topSafe, bottom: bottomSafe, left: 8, right: 8,
                    child: Align(alignment: const Alignment(0, 0.14),
                      child: FittedBox(fit: BoxFit.scaleDown, child: VariantSwitch(value: variant, onChanged: (v) => setState(() => variant = v))))),
                // Short content (for example landscape with a keyboard) retains the controls.
                if (available < 44 && size.maxHeight >= topSafe + 44)
                  Positioned(top: topSafe, left: 8, right: 8,
                    child: Center(child: FittedBox(fit: BoxFit.scaleDown, child: VariantSwitch(value: variant, onChanged: (v) => setState(() => variant = v))))),
              ]);
            }),
          )),
          if (keyVisible) keyboard(compact: narrowHeight),
          if (widget.systemChrome) NavigationChrome(onBack: back, onHome: home, onOverview: () => showSheet(_Sheet.overview)),
        ]),
        if (sheet != null) ...[
          Positioned.fill(child: GestureDetector(onTap: () { hideKeyboard(); setState(() => sheet = null); }, child: const ColoredBox(color: Color(0x85212529)))),
          Positioned(left: 0, right: 0, bottom: widget.systemChrome ? navigationHeight : 0, child: sheetContent(viewport.maxHeight - status - (widget.systemChrome ? navigationHeight : 0))),
          if (widget.systemChrome) Positioned(left: 0, right: 0, bottom: 0, child: NavigationChrome(onBack: back, onHome: home, onOverview: () => setState(() => sheet = null))),
        ],
      ]);
    })),
  );
}
