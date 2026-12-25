import { useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, Radio, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const navItems = [
  { name: "首頁", path: "/" },
  { name: "台灣數據", path: "/taiwan-data" },
  { name: "國際數據", path: "/global-data" },
  { name: "案例", path: "/cases" },
  { name: "新聞", path: "/news" },
  { name: "資源", path: "/resources" },
];

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const tracker = (
    <NavLink to="/crowdfunding-tracker" className="tracker-link" onClick={() => setIsMenuOpen(false)}>
      <Radio className="size-4" aria-hidden="true" />
      <span>募資追蹤</span>
    </NavLink>
  );

  return (
    <header
      className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur-md [container-type:inline-size]"
      onKeyDown={(event) => {
        if (event.key === "Escape" && isMenuOpen) {
          setIsMenuOpen(false);
          menuButton.current?.focus();
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsMenuOpen(false);
      }}
    >
      <div className="container flex h-16 items-center justify-between gap-2 lg:h-[72px]">
        <Link to="/" aria-label="GameCF 首頁" className="flex min-h-11 items-center gap-2" onClick={() => setIsMenuOpen(false)}>
          {/* The original icon includes transparent padding on all four sides. */}
          <span className="size-[36px] overflow-hidden">
            <img
              src="/lovable-uploads/a565a0fc-11ce-4c46-bc85-316fab5f3ddf.png"
              alt=""
              width="36"
              height="36"
              className="translate-y-[4px] scale-[2]"
            />
          </span>
          <span className="text-[22px] font-extrabold tracking-tight sm:text-[24px]">
            Game<span className="text-primary">CF</span>
          </span>
        </Link>

        <div className="ml-auto flex items-center gap-2 lg:hidden">
          {tracker}
          <Button
            ref={menuButton}
            variant="ghost"
            size="icon"
            className="-mr-2 size-[44px] [&_svg]:size-[24px]"
            aria-controls="main-navigation"
            aria-expanded={isMenuOpen}
            aria-label={isMenuOpen ? "關閉選單" : "開啟選單"}
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? <X /> : <Menu />}
          </Button>
        </div>

        <nav
          id="main-navigation"
          aria-label="主選單"
          className={cn(
            "absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-y bg-background p-4 shadow-xl lg:static lg:flex lg:h-full lg:max-h-none lg:items-stretch lg:gap-5 lg:overflow-visible lg:border-none lg:bg-transparent lg:p-0 lg:shadow-none xl:gap-8",
            !isMenuOpen && "hidden",
          )}
        >
          {navItems.map(({ name, path }) => (
            <NavLink
              key={path}
              to={path}
              onClick={() => setIsMenuOpen(false)}
              className={({ isActive }) => cn(
                "flex min-h-11 items-center rounded-md px-4 font-medium transition-colors hover:text-primary lg:rounded-none lg:border-b-2 lg:px-2 lg:pt-0.5 lg:text-[15px]",
                isActive
                  ? "border-primary bg-primary/10 text-primary lg:bg-transparent"
                  : "border-transparent text-foreground/80",
              )}
            >
              {name}
            </NavLink>
          ))}
        </nav>
        <div className="hidden lg:block">{tracker}</div>
      </div>
    </header>
  );
};

export default Header;
