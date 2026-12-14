import { expect, test } from "bun:test";
import { carriersOf, type DecorName } from "../../src/levels/the-kiss/decor";
import { ELEMENT_ORDER } from "../../src/levels/the-kiss/elements";
import { growTrees, type Layout } from "../../src/levels/the-kiss/treePlan";

const placer = { fit: 1, point: (x: number, y: number) => ({ x, y }) };

for (const layout of ["portrait", "landscape"] satisfies Layout[])
  test(`no ornament comes before the branch that carries it (${layout})`, () => {
    const branchOf = new Map(growTrees(layout, placer).map(({ name, branch }) => [name, branch]));
    const turnOf = (element: string): number => (ELEMENT_ORDER as readonly string[]).indexOf(element);
    for (const [ornament, ribbons] of Object.entries(carriersOf(layout)) as [DecorName, string[]][])
      for (const ribbon of ribbons) {
        expect(turnOf(ornament)).toBeGreaterThanOrEqual(0);
        expect(turnOf(branchOf.get(ribbon)!), `${ornament} on ${ribbon}`).toBeLessThan(turnOf(ornament));
      }
  });
