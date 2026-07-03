import type { Company } from "./save";

type SortKey = "name" | "role" | "status" | "via" | "date";

let sortKey: SortKey = "date";
let sortAsc = false;

const STATUS_OPTIONS: Company["status"][] = ["applied", "interview", "offer", "closed", "ghosted"];
const VIA_OPTIONS: Company["via"][] = ["cold", "referral", "network"];

function textCell(
  value: string,
  placeholder: string,
  onChange: (value: string) => void
): HTMLTableCellElement {
  const cell = document.createElement("td");
  const input = document.createElement("input");
  input.type = "text";
  input.value = value;
  input.placeholder = placeholder;
  input.addEventListener("change", () => onChange(input.value.trim()));
  cell.appendChild(input);
  return cell;
}

function selectCell<T extends string>(
  options: readonly T[],
  value: T,
  onChange: (value: T) => void
): HTMLTableCellElement {
  const cell = document.createElement("td");
  const select = document.createElement("select");
  for (const opt of options) {
    const el = document.createElement("option");
    el.value = opt;
    el.textContent = opt;
    el.selected = opt === value;
    select.appendChild(el);
  }
  select.addEventListener("change", () => onChange(select.value as T));
  cell.appendChild(select);
  return cell;
}

export function renderListView(companies: Company[], onChange: () => void): void {
  const tbody = document.getElementById("listview-body") as HTMLTableSectionElement;
  tbody.innerHTML = "";

  const touch = (company: Company) => {
    company.dates.updated = new Date().toISOString();
    onChange();
  };

  const sorted = [...companies].sort((a, b) => {
    let cmp = 0;
    switch (sortKey) {
      case "name": cmp = a.name.localeCompare(b.name); break;
      case "role": cmp = (a.role ?? "").localeCompare(b.role ?? ""); break;
      case "status": cmp = a.status.localeCompare(b.status); break;
      case "via": cmp = a.via.localeCompare(b.via); break;
      case "date": cmp = a.dates.applied.localeCompare(b.dates.applied); break;
    }
    return sortAsc ? cmp : -cmp;
  });

  for (const company of sorted) {
    const tr = document.createElement("tr");

    tr.appendChild(textCell(company.name, "company", (v) => {
      if (v) { company.name = v; touch(company); }
    }));
    tr.appendChild(textCell(company.role ?? "", "role", (v) => {
      company.role = v || undefined;
      touch(company);
    }));
    tr.appendChild(selectCell(STATUS_OPTIONS, company.status, (v) => {
      company.status = v;
      touch(company);
    }));
    tr.appendChild(selectCell(VIA_OPTIONS, company.via, (v) => {
      company.via = v;
      touch(company);
    }));

    const dateCell = document.createElement("td");
    dateCell.textContent = company.dates.applied.slice(0, 10);
    tr.appendChild(dateCell);

    tr.appendChild(textCell(company.link ?? "", "link", (v) => {
      company.link = v || undefined;
      touch(company);
    }));
    tr.appendChild(textCell(company.notes ?? "", "notes", (v) => {
      company.notes = v || undefined;
      touch(company);
    }));

    tbody.appendChild(tr);
  }
}

export function wireListViewSorting(onResort: () => void): void {
  document.querySelectorAll<HTMLElement>("#listview-head [data-sort]").forEach((th) => {
    th.addEventListener("click", () => {
      const key = th.dataset.sort as SortKey;
      if (sortKey === key) {
        sortAsc = !sortAsc;
      } else {
        sortKey = key;
        sortAsc = true;
      }
      onResort();
    });
  });
}
