import { archive } from "@/downloads.mjs";
import { SiGithub, SiThreads, SiX, SiXiaohongshu } from "@icons-pack/react-simple-icons";
import Globe from "kubai-icons-react/duotone/icons/globe";
import Mail from "kubai-icons-react/line/icons/mail";
import Smartphone from "kubai-icons-react/duotone/icons/smartphone";
import { supportUrl } from "@/creator";
import { repository } from "@/header";
import { mark } from "@/mark";

const portfolio = "https://albertaz.com";
const contacts = [
  {
    label: "Xiaohongshu",
    href: "https://www.xiaohongshu.com/user/profile/5557420cc2bdeb32cbc1955f",
    Icon: SiXiaohongshu,
  },
  { label: "X", href: "https://x.com/Az1992Albert", Icon: SiX },
  { label: "Threads", href: "https://www.threads.com/@albert.design.dev", Icon: SiThreads },
  { label: "GitHub", href: "https://github.com/AlbertAZ1992", Icon: SiGithub },
  { label: "Email", href: "mailto:albertaz1992@gmail.com", Icon: Mail },
];

function Creator({ root }: { root: string }) {
  return (
    <div className="creator">
      <a className="brand" href={root}>
        <img src={mark} alt="" width={32} height={43} />
        EveryLandmark
      </a>
      <p>
        Designed and built by <a href={portfolio}>Albert Zhang</a> at{" "}
        <a href="https://7mlstudio.com/">7ML Studio</a>.
      </p>
      <nav className="contactLinks" aria-label="Find Albert Zhang">
        {contacts.map(({ label, href, Icon }) => (
          <a
            key={href}
            href={href}
            title={label}
            aria-label={label === "Email" ? "Email Albert Zhang" : "Albert Zhang on " + label}
            target={href.startsWith("https:") ? "_blank" : undefined}
            rel="noreferrer"
          >
            <Icon size={18} aria-hidden="true" />
          </a>
        ))}
      </nav>
      <a className="tip" href={supportUrl} target="_blank" rel="noreferrer">
        Buy me a coffee <span aria-hidden="true">↗</span>
      </a>
    </div>
  );
}

type Props = { root: string; online: boolean };

export function SiteFooter({ root, online }: Props) {
  return (
    <footer id="footer" className="wrap siteFooter">
      <Creator root={root} />
      <nav aria-label="Library">
        <strong>Library</strong>
        <a href={root + "#library"}>Browse landmarks</a>
        <a href={root + "rights/"}>Rights review</a>
        <a href={root + "#format"}>Model schema</a>
        <a href={root + "catalog.json"}>Model catalog (JSON)</a>
        <a href={root + "docs/guide/"}>Use the skill</a>
        <a href={archive("everylandmark", root)} download>
          Download the skill
        </a>
      </nav>
      <nav aria-label="Community">
        <strong>Community</strong>
        <a href={root + "community/"}>Community hub</a>
        <a href={root + "docs/contribute/"}>How to contribute</a>
        <a href={root + "docs/request/"}>Request a landmark</a>
        <a href={root + "docs/submit/"}>Submit a model</a>
        <a href={root + "docs/correction/"}>Suggest a correction</a>
      </nav>
      <nav aria-label="Project">
        <strong>Project</strong>
        <a href={root + "docs/overview/"}>Documentation</a>
        {online && <a href={repository}>GitHub</a>}
        <a href={root + "docs/development/"}>Development</a>
        <a href={root + "docs/overview/#license"}>License</a>
        <a href={root + "site-credits.txt"}>Third-party credits</a>
      </nav>
      <nav className="products" aria-label="More by Albert">
        <strong>More by Albert</strong>
        <a href="https://everycitymap.com/" title="EveryCityMap · Web">
          <Globe size={18} trigger="parent" aria-hidden="true" />
          EveryCityMap<span className="srOnly"> (Web)</span>
        </a>
        <a href="https://ohmycity.7mlstudio.com/" title="OhMyCity · iOS app">
          <Smartphone size={18} trigger="parent" aria-hidden="true" />
          OhMyCity<span className="srOnly"> (iOS app)</span>
        </a>
      </nav>
    </footer>
  );
}
