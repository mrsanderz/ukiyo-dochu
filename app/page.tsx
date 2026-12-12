import { ExplorerApp } from "@/components/explorer-app";
import { I18nProvider } from "@/lib/i18n/context";

export default function HomePage() {
  return (
    <I18nProvider>
      <ExplorerApp />
    </I18nProvider>
  );
}
