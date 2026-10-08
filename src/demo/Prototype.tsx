import {
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type IconName =
  | "archive"
  | "book"
  | "check"
  | "chevron"
  | "clock"
  | "close"
  | "command"
  | "document"
  | "dots"
  | "folder"
  | "focus"
  | "history"
  | "index"
  | "link"
  | "menu"
  | "moon"
  | "outline"
  | "plus"
  | "search"
  | "settings"
  | "share"
  | "spark"
  | "star"
  | "sun";

const paths: Record<IconName, ReactNode> = {
  archive: <><path d="M4 7h16v13H4z" /><path d="M3 3h18v4H3zM9 11h6" /></>,
  book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v17H6.5A2.5 2.5 0 0 0 4 22z" /><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H13v17h4.5a2.5 2.5 0 0 1 2.5 2z" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  chevron: <path d="m9 18 6-6-6-6" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  command: <path d="M9 6v12a3 3 0 1 1-3-3h12a3 3 0 1 1-3 3V6a3 3 0 1 1 3 3H6a3 3 0 1 1 3-3Z" />,
  document: <><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v5h4M9 13h6M9 17h5" /></>,
  dots: <><circle cx="5" cy="12" r="1" fill="currentColor" /><circle cx="12" cy="12" r="1" fill="currentColor" /><circle cx="19" cy="12" r="1" fill="currentColor" /></>,
  folder: <path d="M3 6h7l2 2h9v11H3z" />,
  focus: <path d="M8 3H3v5M16 3h5v5M21 16v5h-5M8 21H3v-5" />,
  history: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5M12 7v5l3 2" /></>,
  index: <><path d="M8 6h13M8 12h13M8 18h13" /><circle cx="4" cy="6" r="1" fill="currentColor" /><circle cx="4" cy="12" r="1" fill="currentColor" /><circle cx="4" cy="18" r="1" fill="currentColor" /></>,
  link: <><path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.2 1.2" /><path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.2-1.2" /></>,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  moon: <path d="M20 15.5A8.5 8.5 0 0 1 8.5 4 8.5 8.5 0 1 0 20 15.5Z" />,
  outline: <><path d="M5 5h14M9 10h10M9 15h10M13 20h6" /><path d="m4 9 2 1-2 1m4 3 2 1-2 1m4 3 2 1-2 1" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.6v-.2h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z" /></>,
  share: <><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.7 10.7 6.6-4.4m-6.6 7 6.6 4.4" /></>,
  spark: <path d="m12 3 1.4 5.6L19 10l-5.6 1.4L12 17l-1.4-5.6L5 10l5.6-1.4Z" />,
  star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
};

function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function IconButton({ icon, label, onClick, active, className = "" }: { icon: IconName; label: string; onClick?: () => void; active?: boolean; className?: string }) {
  return <button className={`icon-button ${active ? "active" : ""} ${className}`} onClick={onClick} aria-label={label} title={label}><Icon name={icon} /></button>;
}

type TreeItem = { id: string; label: string; type: "space" | "folder" | "book" | "document" | "collection"; children?: TreeItem[]; favorite?: boolean };

const tree: TreeItem[] = [
  { id: "knowledge", label: "PERSONAL KNOWLEDGE", type: "space", children: [
    { id: "philosophy", label: "Philosophy", type: "folder", children: [
      { id: "nietzsche", label: "Nietzsche", type: "folder", children: [
        { id: "master", label: "Master and Slave Morality", type: "document" },
        { id: "eternal", label: "Eternal Recurrence", type: "document" },
        { id: "fragments", label: "Notes and Fragments", type: "document" },
      ] },
      { id: "dostoevsky", label: "Dostoevsky", type: "folder", children: [
        { id: "freedom", label: "Freedom and Responsibility", type: "document" },
      ] },
    ] },
    { id: "biology", label: "Human Biology", type: "folder", children: [
      { id: "motivation", label: "Motivation", type: "document" },
      { id: "sleep", label: "Sleep and Cognition", type: "document" },
    ] },
  ] },
  { id: "writing", label: "WRITING", type: "space", children: [
    { id: "books", label: "Books", type: "folder", children: [
      { id: "human-condition", label: "The Human Condition", type: "book", favorite: true, children: [
        { id: "part-one", label: "Part I — The Individual", type: "folder", children: [
          { id: "desire", label: "Desire", type: "document" },
          { id: "suffering", label: "Suffering", type: "document" },
          { id: "meaning", label: "Meaning", type: "document" },
        ] },
        { id: "part-two", label: "Part II — Society", type: "folder" },
      ] },
    ] },
    { id: "essays", label: "Personal Essays", type: "folder", children: [
      { id: "attention", label: "An Ecology of Attention", type: "document", favorite: true },
      { id: "room", label: "A Room for Unfinished Things", type: "document" },
    ] },
    { id: "research", label: "Research", type: "folder", children: [
      { id: "reading", label: "Reading Notes", type: "document" },
      { id: "sources", label: "Sources and References", type: "collection" },
    ] },
  ] },
];

const documentCopy: Record<string, { title: string; subtitle: string; location: string; kind?: string }> = {
  "human-condition": { title: "The Human Condition", subtitle: "An inquiry into desire, freedom, and the structures that make a life intelligible.", location: "Writing / Books", kind: "Manuscript" },
  desire: { title: "Desire", subtitle: "Notes toward a theory of wanting.", location: "The Human Condition / Part I", kind: "Chapter" },
  attention: { title: "An Ecology of Attention", subtitle: "What we protect when we choose what to notice.", location: "Writing / Personal Essays", kind: "Essay" },
  reading: { title: "Reading Notes", subtitle: "Arguments, questions, and passages worth returning to.", location: "Writing / Research", kind: "Notebook" },
  freedom: { title: "Freedom and Responsibility", subtitle: "The burden of choice in Dostoevsky's moral world.", location: "Personal Knowledge / Philosophy / Dostoevsky", kind: "Note" },
};

const outline = [
  { id: "introduction", label: "Introduction", depth: 0 },
  { id: "individual", label: "I. The Individual", depth: 0 },
  { id: "desire-section", label: "Desire", depth: 1 },
  { id: "biological", label: "Biological drives", depth: 2 },
  { id: "social", label: "Social desire", depth: 2 },
  { id: "suffering-section", label: "Suffering", depth: 1 },
  { id: "freedom-section", label: "Freedom", depth: 1 },
  { id: "society", label: "II. Society", depth: 0 },
  { id: "institutions", label: "Institutions", depth: 1 },
  { id: "power", label: "Power", depth: 1 },
  { id: "meaning-section", label: "III. Meaning", depth: 0 },
  { id: "mortality", label: "Mortality", depth: 1 },
];

function TreeRow({ item, depth, selected, expanded, toggle, select, openMenu }: {
  item: TreeItem; depth: number; selected: string; expanded: Set<string>;
  toggle: (id: string) => void; select: (id: string) => void; openMenu: (e: MouseEvent, item: TreeItem) => void;
}) {
  const hasChildren = Boolean(item.children?.length);
  const isOpen = expanded.has(item.id);
  const icon: IconName = item.type === "book" ? "book" : item.type === "document" ? "document" : item.type === "collection" ? "archive" : "folder";
  return <>
    <div className={`tree-row ${selected === item.id ? "selected" : ""} ${item.type === "space" ? "space-row" : ""}`} style={{ "--depth": depth } as CSSProperties} onClick={() => hasChildren ? toggle(item.id) : select(item.id)} onDoubleClick={() => select(item.id)}>
      <span className={`tree-chevron ${isOpen ? "open" : ""}`}>{hasChildren && <Icon name="chevron" size={13} />}</span>
      {item.type !== "space" && <span className="tree-icon"><Icon name={icon} size={15} /></span>}
      <span className="tree-label">{item.label}</span>
      {item.favorite && <Icon name="star" size={12} />}
      <button className="tree-more" aria-label={`Actions for ${item.label}`} onClick={(e) => { e.stopPropagation(); openMenu(e, item); }}><Icon name="dots" size={15} /></button>
    </div>
    {hasChildren && isOpen && item.children?.map((child) => <TreeRow key={child.id} item={child} depth={depth + (item.type === "space" ? 0 : 1)} selected={selected} expanded={expanded} toggle={toggle} select={select} openMenu={openMenu} />)}
  </>;
}

function Modal({ title, children, onClose, wide = false }: { title: string; children: ReactNode; onClose: () => void; wide?: boolean }) {
  return <div className="modal-backdrop" onMouseDown={onClose}>
    <section className={`modal ${wide ? "wide" : ""}`} onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={title}>
      <div className="modal-header"><div className="modal-title">{title}</div><IconButton icon="close" label="Close" onClick={onClose} /></div>
      {children}
    </section>
  </div>;
}

function SearchModal({ onClose, openDocument }: { onClose: () => void; openDocument: (id: string) => void }) {
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);
  const results = [
    { id: "human-condition", title: "The Human Condition", path: "Writing / Books", text: "Freedom begins not in isolation, but in our response to the world we inherit." },
    { id: "desire", title: "Desire", path: "The Human Condition / Part I", text: "Desire is an orientation toward a world that is not yet complete." },
    { id: "freedom", title: "Freedom and Responsibility", path: "Philosophy / Dostoevsky", text: "To choose is to accept that no one else can bear the meaning of the choice." },
    { id: "attention", title: "An Ecology of Attention", path: "Writing / Personal Essays", text: "Attention is not merely a resource. It is a form of authorship." },
  ].filter((item) => `${item.title} ${item.text}`.toLowerCase().includes(query.toLowerCase()));
  return <Modal title="Search Kora" onClose={onClose} wide>
    <div className="search-box"><Icon name="search" /><input ref={input} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search titles, text, and references…" /></div>
    <div className="search-meta"><span>{results.length} results across this workspace</span><kbd>↑↓</kbd><span>navigate</span><kbd>↵</kbd><span>open</span></div>
    <div className="search-results">
      {results.length ? results.map((result, index) => <button key={result.id} className={`search-result ${index === 0 ? "active" : ""}`} onClick={() => { openDocument(result.id); onClose(); }}>
        <Icon name="document" />
        <span><strong>{result.title}</strong><small>{result.path}</small><p>{result.text}</p></span>
      </button>) : <div className="empty-state"><Icon name="search" size={26} /><strong>No passages found</strong><span>Try a title, phrase, or document location.</span></div>}
    </div>
  </Modal>;
}

function Editor({ docId, activeSection, setActiveSection, onOpenLink }: { docId: string; activeSection: string; setActiveSection: (id: string) => void; onOpenLink: (id: string) => void }) {
  const doc = documentCopy[docId] || { title: tree.flatMap((x) => x.children || []).find((x) => x.id === docId)?.label || "Untitled document", subtitle: "A place to develop this thought.", location: "Kora Workspace", kind: "Document" };
  if (docId !== "human-condition") {
    return <article className="editor-paper">
      <div className="document-kicker">{doc.kind} · {doc.location}</div>
      <div className="document-title" contentEditable suppressContentEditableWarning>{doc.title}</div>
      <div className="document-subtitle" contentEditable suppressContentEditableWarning>{doc.subtitle}</div>
      <div className="document-rule" />
      <div className="prose" contentEditable suppressContentEditableWarning>
        <h2>Working notes</h2>
        <p>Every durable idea begins as a provisional sentence: clear enough to examine, open enough to revise. This page belongs to the same body of thought as the manuscript and can be moved, nested, or linked without losing its context.</p>
        <blockquote>Writing is not the transcription of finished thought. It is the instrument by which thought becomes precise.</blockquote>
        <p>Continue writing here, or use the Index to return to the larger structure. Changes in this prototype remain in the current session.</p>
      </div>
    </article>;
  }
  const jump = (id: string) => ({ id, onMouseEnter: () => setActiveSection(id) });
  return <article className="editor-paper">
    <div className="document-kicker">Manuscript · Draft 7</div>
    <div className="document-title" contentEditable suppressContentEditableWarning>The Human Condition</div>
    <div className="document-subtitle" contentEditable suppressContentEditableWarning>An inquiry into desire, freedom, and the structures that make a life intelligible.</div>
    <div className="document-meta"><span className="status-dot" /> In progress <span>18,426 words</span><span>Revised today</span><span>8 min read in this chapter</span></div>
    <div className="prose" contentEditable suppressContentEditableWarning>
      <section {...jump("introduction")}>
        <h2>Introduction</h2>
        <p>We inherit a world already in motion. Its languages precede our first words; its institutions anticipate our roles; its measures of success wait quietly for our consent. Yet within these inherited forms, a life still has to be made. The human condition is this tension between what is given and what remains possible.</p>
        <p>This book asks how a person becomes an author of a life without pretending to stand outside history, nature, or obligation. Its subject is not independence in the abstract, but the difficult freedom of responding well to circumstances we did not choose.</p>
        <blockquote>Freedom begins not in isolation, but in the quality of our response to the world we inherit.</blockquote>
      </section>
      <section {...jump("individual")}>
        <h2>I. The Individual</h2>
        <p>The individual is neither a sealed interior nor merely the product of social forces. A person takes shape through a continuous exchange: appetite meeting custom, memory meeting expectation, private longing meeting the resistance of other lives.</p>
      </section>
      <section {...jump("desire-section")}>
        <h3>Desire</h3>
        <p>Desire is an orientation toward a world that is not yet complete. To want is to perceive an absence and, at the same time, to imagine a form of completion. This makes desire both a biological event and an act of interpretation.</p>
        <p>Some wants pass through us like weather. Others become architectures. They arrange our days, determine what becomes visible, and recruit memory into a story about where we are going. The crucial question is not whether desire can be escaped, but which desires deserve to organize a life.</p>
      </section>
      <section {...jump("biological")}>
        <h4>Biological drives</h4>
        <p>Hunger, attachment, rest, and the avoidance of pain establish the first grammar of value. The body distinguishes before the mind explains. But a drive never enters consciousness untouched; culture gives appetite an object, a schedule, and often a moral meaning.</p>
      </section>
      <section {...jump("social")}>
        <h4>Social desire</h4>
        <p>We learn what to want partly by watching what others honor. Recognition can enlarge a person by drawing dormant capacities into view, but it can also replace experience with performance. The distinction is subtle: one life is answerable to others; the other is merely displayed to them.</p>
        <div className="callout" contentEditable={false}>
          <span className="callout-icon"><Icon name="link" /></span>
          <span><small>LINKED NOTE</small><button onClick={() => onOpenLink("attention")}>An Ecology of Attention</button><p>How borrowed desire changes what a person is able to notice.</p></span>
        </div>
      </section>
      <section {...jump("suffering-section")}>
        <h3>Suffering</h3>
        <p>Suffering contracts the horizon. The future narrows to relief; the past is reread as a path toward the present wound. Yet suffering also reveals what a person has treated as indispensable. It is information, though never merely information.</p>
        <ul><li>Pain names an experience.</li><li>Suffering names the meaning attached to it.</li><li>Care begins by refusing to confuse either with the whole person.</li></ul>
      </section>
      <section {...jump("freedom-section")}>
        <h3>Freedom</h3>
        <p>Freedom is often imagined as the removal of every constraint. But a life without constraint would also be a life without shape. Language constrains expression and makes literature possible; commitment closes alternatives and makes devotion possible.</p>
        <div className="table-block" contentEditable={false}>
          <div className="table-caption">Working distinction: three dimensions of freedom</div>
          <div className="table-row table-head"><span>Dimension</span><span>Central question</span><span>Failure mode</span></div>
          <div className="table-row"><span>Agency</span><span>Can I act?</span><span>Powerlessness</span></div>
          <div className="table-row"><span>Authorship</span><span>Is this choice mine?</span><span>Conformity</span></div>
          <div className="table-row"><span>Responsibility</span><span>What follows from it?</span><span>Evasion</span></div>
        </div>
      </section>
      <section {...jump("society")}>
        <h2>II. Society</h2>
        <p>No private vocabulary is entirely private. Even rebellion borrows the grammar of what it refuses. Society is the medium in which individuality becomes legible, and the field in which power decides whose individuality may appear.</p>
      </section>
      <section {...jump("institutions")}>
        <h3>Institutions</h3>
        <p>Institutions preserve solutions beyond the lives of those who discovered them. At their best, they carry memory and coordinate care. At their worst, the preservation of form becomes more important than the human purpose the form once served.</p>
      </section>
      <section {...jump("power")}>
        <h3>Power</h3>
        <p>Power is not only command. It is also the quieter capacity to define the situation: to decide which questions are sensible, which histories are relevant, and which futures can be discussed without embarrassment.</p>
      </section>
      <section {...jump("meaning-section")}>
        <h2>III. Meaning</h2>
        <p>Meaning is not an object hidden behind experience. It is the pattern that appears when commitments, actions, and losses are held together over time. A meaningful life is not necessarily a happy one, but it is one whose difficulties belong to something the person can still affirm.</p>
      </section>
      <section {...jump("mortality")}>
        <h3>Mortality</h3>
        <p>Death gives a boundary to authorship. Because time is not unlimited, attention becomes ethical: every sustained yes contains a thousand quiet refusals. Mortality does not make every moment urgent. It makes selection unavoidable.</p>
      </section>
    </div>
  </article>;
}

export default function App() {
  const [selected, setSelected] = useState("human-condition");
  const [expanded, setExpanded] = useState(new Set(["knowledge", "philosophy", "writing", "books", "human-condition", "part-one", "essays", "research"]));
  const [indexOpen, setIndexOpen] = useState(true);
  const [outlineOpen, setOutlineOpen] = useState(true);
  const [focus, setFocus] = useState(false);
  const [dark, setDark] = useState(false);
  const [activeSection, setActiveSection] = useState("introduction");
  const [modal, setModal] = useState<"search" | "create" | "history" | "share" | "settings" | "command" | null>(null);
  const [context, setContext] = useState<{ x: number; y: number; item: TreeItem } | null>(null);
  const [toast, setToast] = useState("");
  const [compact, setCompact] = useState(false);
  const [guides, setGuides] = useState(true);
  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(false);
  const doc = documentCopy[selected] || { title: "Working document", location: "Kora Workspace", subtitle: "", kind: "Document" };
  const previousLayout = useRef({ index: true, outline: true });

  useEffect(() => {
    const handler = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setModal("command"); }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "p") { e.preventDefault(); setModal("search"); }
      if (e.key === "Escape") { setModal(null); setContext(null); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const toggleFocus = () => {
    if (!focus) { previousLayout.current = { index: indexOpen, outline: outlineOpen }; setIndexOpen(false); setOutlineOpen(false); }
    else { setIndexOpen(previousLayout.current.index); setOutlineOpen(previousLayout.current.outline); }
    setFocus(!focus);
  };
  const openDocument = (id: string) => {
    setSelected(id); setActiveSection("introduction"); setContext(null);
    if (window.innerWidth < 760) setIndexOpen(false);
  };
  const toggleTree = (id: string) => setExpanded((old) => {
    const next = new Set(old); next.has(id) ? next.delete(id) : next.add(id); return next;
  });
  const showToast = (message: string) => { setToast(message); window.setTimeout(() => setToast(""), 2400); };
  const navigateOutline = (id: string) => {
    setActiveSection(id);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const commands = useMemo(() => [
    { icon: "plus" as IconName, label: "Create new document", action: () => setModal("create") },
    { icon: "search" as IconName, label: "Search this workspace", action: () => setModal("search"), shortcut: "⌘ P" },
    { icon: "index" as IconName, label: "Toggle Index", action: () => { setIndexOpen(!indexOpen); setModal(null); } },
    { icon: "outline" as IconName, label: "Toggle Outline", action: () => { setOutlineOpen(!outlineOpen); setModal(null); } },
    { icon: "focus" as IconName, label: "Enter focus mode", action: () => { toggleFocus(); setModal(null); }, shortcut: "⇧ ⌘ F" },
    { icon: dark ? "sun" as IconName : "moon" as IconName, label: `Switch to ${dark ? "light" : "dark"} theme`, action: () => { setDark(!dark); setModal(null); } },
  ], [dark, indexOpen, outlineOpen, focus]);

  return <div className={`${dark ? "theme-dark" : ""} ${compact ? "compact" : ""} ${guides ? "show-guides" : ""}`} onClick={() => context && setContext(null)}>
    <div className="app-shell">
      <header className="topbar">
        <div className="brand"><span className="brand-mark">K</span><span>Kora</span></div>
        <button className="workspace-switcher">Private workspace <Icon name="chevron" size={12} /></button>
        <div className="breadcrumb"><span>Writing</span><Icon name="chevron" size={11} /><span>Books</span><Icon name="chevron" size={11} /><strong>{doc.title}</strong></div>
        <div className="topbar-actions">
          <button className="search-trigger" onClick={() => setModal("search")}><Icon name="search" /><span>Search</span><kbd>⌘P</kbd></button>
          <IconButton icon="command" label="Commands (⌘K)" onClick={() => setModal("command")} />
          <IconButton icon={dark ? "sun" : "moon"} label="Toggle theme" onClick={() => setDark(!dark)} />
          <span className="saved-state"><Icon name="check" size={13} />{saving ? "Saving…" : "Saved locally"}</span>
          <button className="avatar" onClick={() => showToast("Account settings are not connected in this prototype.")}>ML</button>
        </div>
      </header>

      <div className="workspace">
        {!indexOpen && !focus && <button className="edge-tab left" onClick={() => setIndexOpen(true)}><Icon name="index" /><span>Index</span></button>}
        <aside className={`index-panel ${indexOpen ? "open" : ""}`}>
          <div className="panel-header">
            <div><span className="panel-eyebrow">Workspace</span><strong>Index</strong></div>
            <div className="panel-actions"><IconButton icon="search" label="Search Index" onClick={() => setModal("search")} /><IconButton icon="plus" label="Create item" onClick={() => setModal("create")} /><IconButton icon="settings" label="Index settings" onClick={() => setModal("settings")} /><IconButton icon="close" label="Hide Index" onClick={() => setIndexOpen(false)} /></div>
          </div>
          <div className="quick-links">
            <button><Icon name="clock" />Recent <span>6</span></button>
            <button><Icon name="star" />Favorites <span>3</span></button>
          </div>
          <div className="tree-scroll">
            {tree.map((item) => <TreeRow key={item.id} item={item} depth={0} selected={selected} expanded={expanded} toggle={toggleTree} select={openDocument} openMenu={(e, i) => setContext({ x: e.clientX, y: e.clientY, item: i })} />)}
          </div>
          <button className="sidebar-footer" onClick={() => setModal("create")}><Icon name="plus" /> New item <kbd>⌘N</kbd></button>
        </aside>

        <main className="editor-area">
          <div className="editor-toolbar">
            <div className="view-tabs">
              <button className="active"><Icon name="document" />Writing</button>
              <button onClick={() => { setOutlineOpen(true); showToast("Outline expanded for structural editing."); }}><Icon name="outline" />Structure</button>
            </div>
            <div className="format-tools" aria-label="Formatting toolbar">
              <button title="Text style">Body <Icon name="chevron" size={11} /></button><span />
              <button title="Bold"><strong>B</strong></button><button title="Italic"><em>I</em></button>
              <button title="Create link"><Icon name="link" size={14} /></button>
            </div>
            <div className="document-actions">
              <IconButton icon="history" label="Version history" onClick={() => setModal("history")} />
              <IconButton icon="share" label="Share" onClick={() => setModal("share")} />
              <IconButton icon="focus" label={focus ? "Exit focus mode" : "Focus mode"} active={focus} onClick={toggleFocus} />
              <IconButton icon="dots" label="Document actions" onClick={() => setModal("settings")} />
            </div>
          </div>
          <div className="editor-scroll" onInput={() => { setSaving(true); window.setTimeout(() => setSaving(false), 700); }}>
            <Editor docId={selected} activeSection={activeSection} setActiveSection={setActiveSection} onOpenLink={openDocument} />
            <div className="editor-end"><span>End of document</span><button onClick={() => document.querySelector(".document-title")?.scrollIntoView({ behavior: "smooth" })}>Back to top</button></div>
          </div>
          <footer className="statusbar"><span><span className="status-dot" /> {saving ? "Saving changes…" : "All changes saved in this session"}</span><span>English (US)</span><span>1,284 words</span><span>100%</span></footer>
        </main>

        {!outlineOpen && !focus && <button className="edge-tab right" onClick={() => setOutlineOpen(true)}><Icon name="outline" /><span>Outline</span></button>}
        <aside className={`outline-panel ${outlineOpen ? "open" : ""}`}>
          <div className="panel-header">
            <div><span className="panel-eyebrow">This document</span><strong>Outline</strong></div>
            <div className="panel-actions"><IconButton icon="plus" label="Add section" onClick={() => showToast("New heading added after the current section.")} /><IconButton icon="close" label="Hide Outline" onClick={() => setOutlineOpen(false)} /></div>
          </div>
          <div className="outline-search"><Icon name="search" /><input placeholder="Filter headings" /></div>
          <div className="outline-list">
            {selected === "human-condition" ? outline.map((item) => <button key={item.id} className={`outline-row ${activeSection === item.id ? "active" : ""}`} style={{ "--outline-depth": item.depth } as CSSProperties} onClick={() => navigateOutline(item.id)}>
              <span className="drag-handle">⠿</span><span>{item.label}</span>
            </button>) : <><button className="outline-row active"><span className="drag-handle">⠿</span><span>Working notes</span></button><div className="outline-empty">Add headings to build this document's structure.</div></>}
          </div>
          <div className="outline-footer"><span><Icon name="spark" size={13} />{outline.length} sections</span><button onClick={() => showToast("All outline branches expanded.")}>Expand all</button></div>
        </aside>
      </div>
    </div>

    {context && <div className="context-menu" style={{ left: context.x, top: context.y }} onClick={(e) => e.stopPropagation()}>
      <div className="context-title">{context.item.label}</div>
      <button onClick={() => { openDocument(context.item.id); setContext(null); }}><Icon name="document" />Open</button>
      <button onClick={() => { setNewName(context.item.label); setModal("create"); setContext(null); }}><Icon name="spark" />Rename</button>
      <button onClick={() => showToast("Added to Favorites")}><Icon name="star" />Add to favorites</button>
      <button onClick={() => showToast("Link copied to clipboard")}><Icon name="link" />Copy link</button>
      <div className="menu-divider" /><button className="danger" onClick={() => showToast("Nothing was deleted in this prototype.")}><Icon name="archive" />Move to trash…</button>
    </div>}

    {modal === "search" && <SearchModal onClose={() => setModal(null)} openDocument={openDocument} />}
    {modal === "command" && <Modal title="Command menu" onClose={() => setModal(null)} wide>
      <div className="search-box"><Icon name="command" /><input autoFocus placeholder="Type a command…" /></div>
      <div className="command-group"><small>WORKSPACE</small>{commands.map((command) => <button key={command.label} onClick={command.action}><Icon name={command.icon} /><span>{command.label}</span>{command.shortcut && <kbd>{command.shortcut}</kbd>}</button>)}</div>
    </Modal>}
    {modal === "create" && <Modal title={newName ? "Rename item" : "Create in Writing"} onClose={() => { setModal(null); setNewName(""); }}>
      <div className="form-stack"><label>Name<input autoFocus value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Untitled" /></label>
        {!newName && <div className="type-grid"><button className="selected"><Icon name="document" /><span>Document<small>Write and structure ideas</small></span></button><button><Icon name="folder" /><span>Folder<small>Group related items</small></span></button><button><Icon name="book" /><span>Book<small>Long-form manuscript</small></span></button><button><Icon name="archive" /><span>Collection<small>References and sources</small></span></button></div>}
        <label>Location<button className="select-field"><Icon name="folder" />Writing <Icon name="chevron" /></button></label>
      </div>
      <div className="modal-footer"><button className="secondary" onClick={() => setModal(null)}>Cancel</button><button className="primary" onClick={() => { setModal(null); setNewName(""); showToast(newName ? "Item renamed" : "New document created in this session"); }}>Confirm</button></div>
    </Modal>}
    {modal === "history" && <Modal title="Version history" onClose={() => setModal(null)}>
      <div className="history-current"><span><Icon name="check" /></span><div><strong>Current version</strong><small>Today, 4:32 PM · You</small></div><span className="tag">Draft 7</span></div>
      <div className="history-list"><div className="history-day">TODAY</div>
        <button><span className="history-line" /><div><strong>Introduction revised</strong><small>3:48 PM · Mara Lin</small></div><span>312 words changed</span></button>
        <button><span className="history-line" /><div><strong>Freedom moved after Suffering</strong><small>11:16 AM · You</small></div><span>Structure edited</span></button>
        <div className="history-day">YESTERDAY</div>
        <button><span className="history-line" /><div><strong>Social desire expanded</strong><small>6:04 PM · Elias Ward</small></div><span>Reference added</span></button>
        <button><span className="history-line" /><div><strong>Draft 6 created</strong><small>9:22 AM · You</small></div><span>Saved checkpoint</span></button>
      </div>
      <div className="modal-note">Previous versions are shown as a prototype and cannot be restored.</div>
    </Modal>}
    {modal === "share" && <Modal title="Share The Human Condition" onClose={() => setModal(null)}>
      <div className="share-access"><Icon name="archive" /><span><strong>Private project</strong><small>Only invited people can open this manuscript.</small></span></div>
      <div className="invite-row"><input placeholder="Email address" /><button className="select-field">Can edit <Icon name="chevron" /></button><button className="primary" onClick={() => showToast("Invitation prepared locally; no email was sent.")}>Invite</button></div>
      <div className="people-list"><small>PEOPLE WITH ACCESS</small>
        {[["ML","Mara Lin","Owner"],["EW","Elias Ward","Can edit"],["AN","Amara Nwosu","Can comment"]].map((p) => <div key={p[1]}><span className="person-avatar">{p[0]}</span><span><strong>{p[1]}</strong><small>{p[1] === "Mara Lin" ? "mara@example.com" : "Collaborator"}</small></span><button>{p[2]}<Icon name="chevron" size={11} /></button></div>)}
      </div>
      <div className="modal-note">Sharing controls are illustrative; no invitation or permission change is sent.</div>
    </Modal>}
    {modal === "settings" && <Modal title="Appearance & layout" onClose={() => setModal(null)}>
      <div className="settings-list">
        <div><span><strong>Theme</strong><small>Choose a comfortable writing surface.</small></span><div className="segmented"><button className={!dark ? "active" : ""} onClick={() => setDark(false)}><Icon name="sun" />Light</button><button className={dark ? "active" : ""} onClick={() => setDark(true)}><Icon name="moon" />Dark</button></div></div>
        <div><span><strong>Index density</strong><small>Adjust vertical space between items.</small></span><div className="segmented"><button className={!compact ? "active" : ""} onClick={() => setCompact(false)}>Comfortable</button><button className={compact ? "active" : ""} onClick={() => setCompact(true)}>Compact</button></div></div>
        <div><span><strong>Hierarchy guides</strong><small>Show subtle lines for nested items.</small></span><button className={`switch ${guides ? "on" : ""}`} onClick={() => setGuides(!guides)}><span /></button></div>
      </div>
      <div className="modal-footer"><button className="primary" onClick={() => setModal(null)}>Done</button></div>
    </Modal>}
    {toast && <div className="toast"><Icon name="check" />{toast}</div>}
  </div>;
}
