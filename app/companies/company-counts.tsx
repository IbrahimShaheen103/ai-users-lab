import type { Company } from "./companies";

export function CompanyCounts({ company }: { company: Pick<Company, "employeeCount" | "departmentCount"> }) {
  const { employeeCount, departmentCount } = company;
  return (
    <p className="flex flex-wrap gap-x-3 gap-y-1 tabular-nums">
      <span>{employeeCount} {employeeCount === 1 ? "employee" : "employees"}</span>
      <span>{departmentCount} {departmentCount === 1 ? "department" : "departments"}</span>
    </p>
  );
}
