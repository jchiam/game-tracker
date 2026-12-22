/**
 * One query of a combined load (`load_game_rows` RPC, jonzone-supabase
 * migration 20261222000000): a root table and the child tables embedded in
 * it. The function returns whole rows, so column names are not part of it.
 */
export interface QueryDescription {
  table: string;
  /** Root column to sort by, descending. */
  order_desc?: string;
  children?: QueryDescription[];
}

/**
 * Derives a query description from a PostgREST select string, so the select
 * stays the single source of truth for what a query embeds. Only plain
 * `table ( ... )` embeds are understood: an alias, a join hint, or unbalanced
 * parentheses throw, because the RPC could not reproduce them.
 */
export function describeSelect(table: string, select: string): QueryDescription {
  let at = 0;

  const parseList = (nested: boolean): QueryDescription[] => {
    const children: QueryDescription[] = [];
    let token = '';
    while (at < select.length) {
      const char = select[at++];
      if (char === '(') {
        const name = token.trim();
        if (!/^[a-z0-9_]+$/.test(name)) {
          throw new Error(`Unsupported embed "${name}" in select for ${table}`);
        }
        const grandchildren = parseList(true);
        children.push(
          grandchildren.length ? { table: name, children: grandchildren } : { table: name },
        );
        token = '';
      } else if (char === ')') {
        if (!nested) throw new Error(`Unbalanced ")" in select for ${table}`);
        return children;
      } else if (char === ',') {
        token = '';
      } else {
        token += char;
      }
    }
    if (nested) throw new Error(`Unbalanced "(" in select for ${table}`);
    return children;
  };

  const children = parseList(false);
  return children.length ? { table, children } : { table };
}
