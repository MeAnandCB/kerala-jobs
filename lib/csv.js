// Saves rows as a CSV file. A leading quote stops spreadsheets from running a cell as a formula.
export function saveCsv(fileName, rows) {
  const safe = (v) => '"' + String(v).replace(/^([=+\-@\t\r])/, "'$1").replace(/"/g, '""') + '"';
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + rows.map((r) => r.map(safe).join(",")).join("\r\n")], { type: "text/csv" }));
  a.download = fileName; a.click(); URL.revokeObjectURL(a.href);
}
