import { Card, LinkButton, Page } from "@/components/ui";

export default function ConfigPage() {
  return (
    <Page width="narrow">
      <h1>Config</h1>
      <Card style={{ display: "grid", gap: 12, padding: 16 }}>
        <LinkButton href="/config/exercises" variant="secondary">Exercises</LinkButton>
        <LinkButton href="/config/templates" variant="secondary">Templates</LinkButton>
      </Card>
    </Page>
  );
}
