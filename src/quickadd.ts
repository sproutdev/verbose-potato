import type { Company } from "./save";

function newId(): string {
  return crypto.randomUUID();
}

export function createCompany(name: string, size: Company["size"]): Company {
  const now = new Date().toISOString();
  return {
    id: newId(),
    name,
    size,
    status: "applied",
    via: "cold",
    excitement: 2,
    remote: false,
    dates: { applied: now, updated: now },
  };
}

// Quick-add is sacred: type a name, tap Corporate or Startup, done.
export function wireQuickAdd(onAdd: (company: Company) => void): void {
  const nameInput = document.getElementById("quickadd-name") as HTMLInputElement;
  const corporateBtn = document.getElementById("quickadd-corporate") as HTMLButtonElement;
  const startupBtn = document.getElementById("quickadd-startup") as HTMLButtonElement;

  const submit = (size: Company["size"]) => {
    const name = nameInput.value.trim();
    if (!name) {
      nameInput.focus();
      return;
    }
    onAdd(createCompany(name, size));
    nameInput.value = "";
    nameInput.focus();
  };

  corporateBtn.addEventListener("click", () => submit("corporate"));
  startupBtn.addEventListener("click", () => submit("startup"));
  nameInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") submit("corporate");
  });
}
