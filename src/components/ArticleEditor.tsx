import { useEffect, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Underline from '@tiptap/extension-underline';
import Image from '@tiptap/extension-image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { articleHtml } from '@/lib/article-content.mjs';

export default function ArticleEditor({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [insert, setInsert] = useState<'link' | 'image' | null>(null);
  const [url, setUrl] = useState('');
  const [alt, setAlt] = useState('');
  const [error, setError] = useState('');
  const editor = useEditor({
    extensions: [StarterKit.configure({ heading: { levels: [2, 3] } }), Underline,
      Link.configure({ openOnClick: false, protocols: ['https', 'http', 'mailto'] }), Image.configure({ allowBase64: false })],
    content: articleHtml(value),
    editorProps: { attributes: { id: 'news-content-editor', role: 'textbox', 'aria-label': '新聞內容', 'aria-multiline': 'true', class: 'article-content min-h-[280px] p-4 outline-none' } },
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });

  useEffect(() => {
    if (editor && articleHtml(value) !== articleHtml(editor.getHTML())) editor.commands.setContent(articleHtml(value), false);
  }, [editor, value]);

  if (!editor) return <p role="status">載入編輯器...</p>;
  const actions = [
    { label: '一般段落', active: editor.isActive('paragraph'), run: () => editor.chain().focus().setParagraph().run() },
    { label: '標題 2', active: editor.isActive('heading', { level: 2 }), run: () => editor.chain().focus().toggleHeading({ level: 2 }).run() },
    { label: '標題 3', active: editor.isActive('heading', { level: 3 }), run: () => editor.chain().focus().toggleHeading({ level: 3 }).run() },
    { label: '粗體', active: editor.isActive('bold'), run: () => editor.chain().focus().toggleBold().run() },
    { label: '斜體', active: editor.isActive('italic'), run: () => editor.chain().focus().toggleItalic().run() },
    { label: '底線', active: editor.isActive('underline'), run: () => editor.chain().focus().toggleUnderline().run() },
    { label: '刪除線', active: editor.isActive('strike'), run: () => editor.chain().focus().toggleStrike().run() },
    { label: '項目清單', active: editor.isActive('bulletList'), run: () => editor.chain().focus().toggleBulletList().run() },
    { label: '編號清單', active: editor.isActive('orderedList'), run: () => editor.chain().focus().toggleOrderedList().run() },
    { label: '引用', active: editor.isActive('blockquote'), run: () => editor.chain().focus().toggleBlockquote().run() },
  ];
  const applyInsert = () => {
    let parsed: URL;
    try { parsed = new URL(url.trim()); } catch { setError('請輸入完整有效網址。'); return; }
    if (!(insert === 'image' ? ['https:', 'http:'] : ['https:', 'http:', 'mailto:']).includes(parsed.protocol)) {
      setError('僅接受 http、https 網址；連結也可使用 mailto。'); return;
    }
    if (insert === 'image') editor.chain().focus().setImage({ src: parsed.href, alt }).run();
    else editor.chain().focus().extendMarkRange('link').setLink({ href: parsed.href }).run();
    setInsert(null); setError('');
  };
  return <div className="rounded-md border border-input bg-background">
    <div role="group" aria-label="文章格式工具" className="flex flex-wrap gap-1 border-b border-border p-2">
      {actions.map(action => <Button key={action.label} type="button" size="sm" variant={action.active ? 'secondary' : 'ghost'} aria-pressed={action.active}
        onMouseDown={event => event.preventDefault()} onClick={action.run}>{action.label}</Button>)}
      <Button type="button" size="sm" variant="ghost" onClick={() => { setInsert('link'); setUrl(editor.getAttributes('link').href || ''); setError(''); }}>插入連結</Button>
      <Button type="button" size="sm" variant="ghost" disabled={!editor.isActive('link')} onClick={() => editor.chain().focus().unsetLink().run()}>移除連結</Button>
      <Button type="button" size="sm" variant="ghost" onClick={() => { setInsert('image'); setUrl(''); setAlt(''); setError(''); }}>插入圖片</Button>
      <Button type="button" size="sm" variant="ghost" onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}>清除格式</Button>
      <Button type="button" size="sm" variant="ghost" disabled={!editor.can().undo()} onClick={() => editor.chain().focus().undo().run()}>復原</Button>
      <Button type="button" size="sm" variant="ghost" disabled={!editor.can().redo()} onClick={() => editor.chain().focus().redo().run()}>重做</Button>
    </div>
    {insert && <div className="space-y-2 border-b border-border p-3">
      <Label htmlFor="article-insert-url">{insert === 'image' ? '圖片網址' : '連結網址'}</Label>
      <Input id="article-insert-url" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://" />
      {insert === 'image' && <><Label htmlFor="article-image-alt">圖片說明</Label><Input id="article-image-alt" value={alt} onChange={e => setAlt(e.target.value)} /></>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="flex gap-2"><Button type="button" size="sm" onClick={applyInsert}>套用</Button><Button type="button" variant="outline" size="sm" onClick={() => setInsert(null)}>關閉</Button></div>
    </div>}
    <EditorContent editor={editor} />
    <p className="border-t border-border px-4 py-2 text-xs text-muted-foreground">可直接編排文章或貼上內容。支援 Ctrl／⌘ + B 粗體、I 斜體、Z 復原。</p>
  </div>;
}