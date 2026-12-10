"use client";

import {
  type ColumnDef,
  type OnChangeFn,
  type Row,
  type RowData,
  type RowSelectionState,
  useTable,
} from "@tanstack/react-table";
import { Button } from "@ui-sdk/react/button";
import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox";
import { CheckIcon, MinusIcon } from "lucide-react";
import { type ReactNode, useCallback, useMemo, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { type DataTableFeatures, features } from "./data-table-features";

type SelectionActionsContext<TData> = {
  clearSelection: () => void;
  selectedRows: TData[];
};

type SelectableDataTableProps<TData extends RowData> = {
  columns: ColumnDef<DataTableFeatures, TData>[];
  data: TData[];
  getRowId: (row: TData) => string;
  getRowLabel?: (row: TData) => string;
  onRowClick?: (row: TData) => void;
  renderSelectionActions?: (
    context: SelectionActionsContext<TData>
  ) => ReactNode;
};

function SelectAllCheckbox({
  checked,
  indeterminate,
  onCheckedChange,
}: {
  checked: boolean;
  indeterminate: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  const handleCheckedChange = useCallback(
    (value: boolean | "indeterminate") => onCheckedChange(value !== false),
    [onCheckedChange]
  );

  return (
    <Checkbox
      aria-label="Select all rows on this page"
      checked={indeterminate ? "indeterminate" : checked}
      onCheckedChange={handleCheckedChange}
    >
      <CheckboxIndicator>
        {(state) =>
          state.indeterminate ? (
            <MinusIcon aria-hidden="true" />
          ) : (
            <CheckIcon aria-hidden="true" />
          )
        }
      </CheckboxIndicator>
    </Checkbox>
  );
}

function SelectableDataTableRow<TData extends RowData>({
  children,
  onRowClick,
  row,
  rowLabel,
}: {
  children: ReactNode;
  onRowClick?: (row: TData) => void;
  row: Row<DataTableFeatures, TData>;
  rowLabel: string;
}) {
  const { original } = row;
  const handleClick = useCallback(
    () => onRowClick?.(original),
    [onRowClick, original]
  );
  const handleCheckboxCellClick = useCallback(
    (event: React.MouseEvent<HTMLTableCellElement>) => event.stopPropagation(),
    []
  );
  const handleToggleSelected = useCallback(() => row.toggleSelected(), [row]);

  return (
    <TableRow
      className={onRowClick ? "cursor-pointer" : undefined}
      data-state={row.getIsSelected() && "selected"}
      onClick={onRowClick ? handleClick : undefined}
    >
      <TableCell onClick={handleCheckboxCellClick}>
        <Checkbox
          aria-label={`Select ${rowLabel}`}
          checked={row.getIsSelected()}
          onCheckedChange={handleToggleSelected}
        >
          <CheckboxIndicator>
            <CheckIcon aria-hidden="true" />
          </CheckboxIndicator>
        </Checkbox>
      </TableCell>
      {children}
    </TableRow>
  );
}

export function SelectableDataTable<TData extends RowData>({
  columns,
  data,
  getRowId,
  getRowLabel = (row) => getRowId(row),
  onRowClick,
  renderSelectionActions,
}: SelectableDataTableProps<TData>) {
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const handleRowSelectionChange: OnChangeFn<RowSelectionState> = useCallback(
    (updater) => {
      setRowSelection((current) =>
        typeof updater === "function" ? updater(current) : updater
      );
    },
    []
  );
  const table = useTable({
    columns,
    data,
    enableRowSelection: true,
    features,
    getRowId,
    onRowSelectionChange: handleRowSelectionChange,
    state: { rowSelection },
  });
  const selectedRows = useMemo(
    () => table.getSelectedRowModel().rows.map((row) => row.original),
    [table]
  );
  const clearSelection = useCallback(() => table.resetRowSelection(), [table]);
  const handleToggleAllPageRowsSelected = useCallback(
    () => table.toggleAllPageRowsSelected(),
    [table]
  );

  return (
    <div className="flex flex-col gap-2">
      {selectedRows.length > 0 ? (
        <div className="flex items-center justify-between rounded-lg border bg-background px-3 py-2">
          <span className="text-muted-foreground text-sm">
            {selectedRows.length} selected
          </span>
          <div className="flex items-center gap-2">
            {renderSelectionActions?.({ clearSelection, selectedRows })}
            <Button className="h-8" onClick={clearSelection}>
              Clear selection
            </Button>
          </div>
        </div>
      ) : null}
      <div className="overflow-hidden rounded-lg border bg-background">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                <TableHead>
                  <SelectAllCheckbox
                    checked={table.getIsAllPageRowsSelected()}
                    indeterminate={table.getIsSomePageRowsSelected()}
                    onCheckedChange={handleToggleAllPageRowsSelected}
                  />
                </TableHead>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder ? null : table.FlexRender({ header })}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <SelectableDataTableRow
                  key={row.id}
                  onRowClick={onRowClick}
                  row={row}
                  rowLabel={getRowLabel(row.original)}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {table.FlexRender({ cell })}
                    </TableCell>
                  ))}
                </SelectableDataTableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  className="h-24 text-center text-muted-foreground"
                  colSpan={columns.length + 1}
                >
                  No results.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
