import { Mail } from "lucide-react";
import { Link } from "react-router-dom";

const Footer = () => (
  <footer className="mt-12 border-t bg-card/50">
    <div className="container flex flex-col items-center justify-between gap-3 py-6 text-sm text-muted-foreground md:flex-row">
      <span className="font-semibold text-foreground">GameCF 數位遊戲群眾募資資訊站</span>
      <nav aria-label="頁尾" className="flex flex-wrap items-center justify-center gap-x-6">
        <Link to="/about" className="inline-flex min-h-11 items-center hover:text-primary">關於我們</Link>
        <Link to="/changelog" className="inline-flex min-h-11 items-center hover:text-primary">更新紀錄</Link>
        <a href="mailto:service@pa023315.com" className="inline-flex min-h-11 items-center gap-2 [overflow-wrap:anywhere] hover:text-primary">
          <Mail className="size-4" aria-hidden="true" />
          <span className="sr-only">聯繫我們</span>
          service@pa023315.com
        </a>
      </nav>
    </div>
  </footer>
);

export default Footer;
