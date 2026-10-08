import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import Dialog from "../../components/Dialog";

/** Preview a bounded excerpt; never construct a rich DOM for the entire archive. */
export default function ReadingPreview({ text, firstLine, onClose }: { text: string; firstLine: number; onClose(): void }) {
  return <Dialog title="Reading preview" onClose={onClose}><div className="reading-preview"><p className="preview-note">Excerpt beginning at line {firstLine}. Raw HTML, remote images, and active links are disabled in this first version.</p><Markdown remarkPlugins={[remarkGfm]} skipHtml components={{ a: ({ children }) => <span className="preview-link">{children}</span>, img: ({ alt }) => <span className="preview-note">[Image: {alt || "attachment"}]</span> }}>{text}</Markdown></div></Dialog>;
}
