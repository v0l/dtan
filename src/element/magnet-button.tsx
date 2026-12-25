import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "./button";
import CopyIcon from "./icon/copy";
import MagnetIcon from "./icon/magnet";

export async function copyText(text: string): Promise<void> {
  await navigator.clipboard.writeText(text);
}

export function copyLabel(copied: boolean): string {
  return copied ? "Copied" : "Copy magnet link";
}

interface MagnetButtonProps {
  magnet: string;
  className?: string;
}

export function MagnetButton({ magnet, className }: MagnetButtonProps) {
  const [copied, setCopied] = useState(false);

  async function copyMagnet() {
    await copyText(magnet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className={className ?? "flex flex-col gap-2"}>
      <Link to={magnet} className="self-start">
        <Button type="primary" className="flex gap-1 items-center">
          <MagnetIcon />
          Get this torrent
        </Button>
      </Link>
      <Button type="secondary" className="flex gap-1 items-center self-start" onClick={copyMagnet}>
        <CopyIcon />
        {copyLabel(copied)}
      </Button>
      <p className="text-sm text-neutral-400">
        Get this torrent opens your torrent app. Without one, install a torrent app or paste the copied link.
      </p>
    </div>
  );
}
