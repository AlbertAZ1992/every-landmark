import { archive, repository } from "@/downloads.mjs";
import BookOpen from "kubai-icons-react/duotone/icons/book-open";
import Coffee from "kubai-icons-react/duotone/icons/coffee";
import Download from "kubai-icons-react/duotone/icons/download";
import GitBranch from "kubai-icons-react/duotone/icons/git-branch";
import Layers from "kubai-icons-react/duotone/icons/layers";
import Network from "kubai-icons-react/duotone/icons/network";
import Users from "kubai-icons-react/duotone/icons/users";
import { supportUrl } from "@/creator";
import { mark } from "@/mark";

export { repository };

const navigation = [
  ["Library", "#library", Layers],
  ["Docs", "docs/overview/", BookOpen],
  ["Schema", "#format", Network],
  ["Community", "community/", Users],
] as const;

type Props = {
  area: (typeof navigation)[number][0] | "Rights";
  root: string;
  online: boolean;
};

export function Header({ area, root, online }: Props) {
  return (
    <header className="wrap top">
      <a className="brand" href={root}>
        <img src={mark} alt="" width={41} height={56} />
        EveryLandmark
      </a>
      <nav aria-label="Main">
        {navigation.map(([label, href, Icon]) => (
          <a key={label} href={root + href} aria-current={area === label ? "page" : undefined}>
            <Icon size={20} trigger="parent" />
            {label}
          </a>
        ))}
      </nav>
      <div className="extras">
        {online && (
          <a href={repository} aria-label="GitHub" title="GitHub">
            <GitBranch trigger="parent" size={21} />
          </a>
        )}
        {area !== "Library" && (
          <a
            href={archive("everylandmark", root)}
            download
            title="Download Skill ZIP"
            aria-label="Download the Skill"
          >
            <Download trigger="parent" size={20} />
          </a>
        )}
        <a
          className="coffee"
          href={supportUrl}
          aria-label="Buy me a coffee"
          title="Buy me a coffee"
          target="_blank"
          rel="noreferrer"
        >
          <Coffee trigger="parent" size={23} />
        </a>
      </div>
    </header>
  );
}
