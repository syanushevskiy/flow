import { Fragment } from "react";
import { CircleAlert, GitBranch, Plus, X } from "lucide-react";
import {
  Button,
  addPartVariants,
  conditionControlVariants,
  conditionPreviewVariants,
  conditionTokenVariants,
  joinerVariants,
  nestedGroupVariants,
  parenVariants,
  ruleChipVariants,
  valueKindToggleVariants,
} from "com.db.tws.xsight.flow.components";
import type {
  ConditionBuilderState,
  ConditionGroupView,
  ConditionRuleView,
} from "../hooks/use-condition-builder";

/**
 * The edge **condition builder** — JSX only; every value, label and
 * problem comes from `useConditionBuilder`.
 *
 * The condition is built as ONE line that reads the way it is evaluated,
 * wrapping where the form is too narrow:
 *
 *   when [status is approved] AND [role is admin] AND ( [tier is gold] OR [vip is true] )
 *
 * Each rule is a chip (field · operator · value, every control sized to
 * its text), an AND / OR pill sits between two parts — press it to switch
 * the group — and a nested group is its parts between big violet
 * parentheses. "+ rule" and "+ ( group )" at the end of a group add to it.
 * Under the line, the condition read as a sentence and as the CEL the
 * server runs. Read-only, every control is disabled and nothing can be
 * added or removed.
 */

interface PartProps {
  state: ConditionBuilderState;
}

interface GroupProps extends PartProps {
  group: ConditionGroupView;
}

interface RuleProps extends PartProps {
  rule: ConditionRuleView;
}

/** The AND / OR pill between two parts; pressing it switches the whole group. */
function Joiner({ group, state }: GroupProps) {
  return state.readOnly ? (
    <span data-testid="condition-joiner" className={joinerVariants({ join: group.join })}>
      {group.join}
    </span>
  ) : (
    <button
      type="button"
      data-testid="condition-joiner"
      aria-label={group.labels.joiner}
      title={group.labels.joiner}
      onClick={() => state.toggleJoin(group.id)}
      className={joinerVariants({ join: group.join, interactive: true })}
    >
      {group.join}
    </button>
  );
}

function RuleChip({ rule, state }: RuleProps) {
  return (
    <span
      role="group"
      aria-label={rule.labels.rule}
      data-testid="condition-rule"
      data-rule={rule.number}
      data-invalid={rule.problem ? "true" : undefined}
      className={ruleChipVariants({ invalid: !!rule.problem })}
    >
      <span className="flex min-w-0 flex-wrap items-center">
        <input
          type="text"
          list={state.fieldListId}
          aria-label={rule.labels.field}
          aria-invalid={rule.fieldInvalid}
          aria-describedby={rule.fieldInvalid ? rule.problemId : undefined}
          placeholder={rule.fieldPlaceholder}
          size={rule.fieldSize}
          autoComplete="off"
          spellCheck={false}
          value={rule.field}
          disabled={state.readOnly}
          onChange={(e) => state.setField(rule.id, e.target.value)}
          className={conditionControlVariants({ part: "field" })}
        />
        <select
          aria-label={rule.labels.operator}
          value={rule.operator}
          disabled={state.readOnly}
          onChange={(e) =>
            state.setOperator(rule.id, e.target.value as ConditionRuleView["operator"])
          }
          className={conditionControlVariants({ part: "operator" })}
        >
          {state.operatorOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <span className="flex min-w-0 items-center">
          <button
            type="button"
            aria-label={rule.labels.valueKind}
            title={rule.labels.valueKind}
            disabled={state.readOnly}
            onClick={() => state.setValueKind(rule.id, rule.nextValueKind)}
            className={valueKindToggleVariants()}
          >
            {rule.kindBadge}
          </button>
          {rule.valueKind === "boolean" ? (
            <select
              aria-label={rule.labels.value}
              value={rule.value}
              disabled={state.readOnly}
              onChange={(e) => state.setValue(rule.id, e.target.value)}
              className={conditionControlVariants({ part: "value" })}
            >
              <option value="true">true</option>
              <option value="false">false</option>
            </select>
          ) : (
            <input
              type="text"
              inputMode={rule.valueKind === "number" ? "decimal" : undefined}
              aria-label={rule.labels.value}
              aria-invalid={rule.valueInvalid}
              aria-describedby={rule.valueInvalid ? rule.problemId : undefined}
              placeholder={rule.valuePlaceholder}
              size={rule.valueSize}
              autoComplete="off"
              spellCheck={false}
              value={rule.value}
              disabled={state.readOnly}
              onChange={(e) => state.setValue(rule.id, e.target.value)}
              className={conditionControlVariants({ part: "value" })}
            />
          )}
        </span>
        {!state.readOnly && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={rule.labels.remove}
            title={rule.labels.remove}
            onClick={() => state.remove(rule.id)}
            className="h-6 w-6 shrink-0 rounded-full text-muted-foreground hover:text-destructive"
          >
            <X className="h-3 w-3" aria-hidden />
          </Button>
        )}
      </span>
      {rule.problem && (
        <span
          id={rule.problemId}
          data-testid="condition-problem"
          className="flex items-center gap-1 px-1 pb-0.5 text-[11px] text-destructive"
        >
          <CircleAlert className="h-3 w-3 shrink-0" aria-hidden />
          {rule.problem}
        </span>
      )}
    </span>
  );
}

/** "+ rule" and "+ ( group )" at the end of a group. */
function AddParts({ group, state }: GroupProps) {
  return (
    <>
      <button
        type="button"
        aria-label={group.labels.addRule}
        title={group.labels.addRule}
        onClick={() => state.addRule(group.id)}
        className={addPartVariants({ part: "rule" })}
      >
        <Plus className="h-3 w-3" aria-hidden />
        rule
      </button>
      {group.canAddGroup && (
        <button
          type="button"
          aria-label={group.labels.addGroup}
          title={group.labels.addGroup}
          onClick={() => state.addGroup(group.id)}
          className={addPartVariants({ part: "group" })}
        >
          <Plus className="h-3 w-3" aria-hidden />( group )
        </button>
      )}
    </>
  );
}

/** A group's parts in reading order — the joiner pill between each two — then its add buttons. */
function GroupParts({ group, state }: GroupProps) {
  return (
    <>
      {group.parts.map((part, index) => (
        <Fragment key={part.id}>
          {index > 0 && <Joiner group={group} state={state} />}
          {part.kind === "rule" ? (
            <RuleChip rule={part} state={state} />
          ) : (
            <NestedGroup group={part} state={state} />
          )}
        </Fragment>
      ))}
      {!state.readOnly && <AddParts group={group} state={state} />}
    </>
  );
}

function NestedGroup({ group, state }: GroupProps) {
  return (
    <span
      role="group"
      aria-label={group.labels.group}
      data-testid="condition-group"
      data-group={group.number}
      data-join={group.join}
      className={nestedGroupVariants({ invalid: !!group.problem })}
    >
      <span aria-hidden className={parenVariants()}>
        (
      </span>
      <GroupParts group={group} state={state} />
      <span aria-hidden className={parenVariants()}>
        )
      </span>
      {!state.readOnly && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={group.labels.remove}
          title={group.labels.remove}
          onClick={() => state.remove(group.id)}
          className="h-6 w-6 shrink-0 rounded-full text-muted-foreground hover:text-destructive"
        >
          <X className="h-3 w-3" aria-hidden />
        </Button>
      )}
      {group.problem && (
        <span
          data-testid="condition-problem"
          className="flex basis-full items-center gap-1 px-1 text-[11px] text-destructive"
        >
          <CircleAlert className="h-3 w-3 shrink-0" aria-hidden />
          {group.problem}
        </span>
      )}
    </span>
  );
}

/** The condition read back: a sentence, its CEL — or what is still missing. */
function ConditionPreviewPanel({ state }: PartProps) {
  return state.preview.status === "complete" ? (
    <div
      data-testid="condition-preview"
      data-status="complete"
      className={conditionPreviewVariants({ status: "complete" })}
    >
      <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
        Reads as
      </span>
      <p data-testid="condition-sentence" className="text-sm leading-relaxed">
        {state.preview.tokens.map((token) => (
          <span key={token.key}>
            {token.spaced ? " " : ""}
            <span className={conditionTokenVariants({ style: token.style })}>{token.text}</span>
          </span>
        ))}
      </p>
      <div className="flex items-start gap-1.5">
        <span className="mt-px shrink-0 rounded bg-background px-1 font-mono text-[9px] font-semibold uppercase tracking-wide text-muted-foreground ring-1 ring-inset ring-border">
          CEL
        </span>
        <code
          data-testid="condition-cel"
          className="min-w-0 break-all font-mono text-xs text-foreground/80"
        >
          {state.preview.cel}
        </code>
      </div>
    </div>
  ) : state.preview.status === "incomplete" ? (
    <div
      data-testid="condition-preview"
      data-status={state.preview.revealed ? "refused" : "incomplete"}
      role={state.preview.revealed ? "alert" : undefined}
      className={conditionPreviewVariants({
        status: state.preview.revealed ? "refused" : "incomplete",
      })}
    >
      <p className="flex items-center gap-1.5 text-xs">
        <CircleAlert className="h-3.5 w-3.5 shrink-0" aria-hidden />
        {state.preview.message}
      </p>
    </div>
  ) : null;
}

export interface ConditionBuilderProps {
  state: ConditionBuilderState;
}

export function ConditionBuilder({ state }: ConditionBuilderProps) {
  return (
    <section
      ref={state.rootRef}
      aria-labelledby={state.headingId}
      data-testid="condition-builder"
      data-readonly={state.readOnly ? "true" : undefined}
      className="flex flex-col gap-2"
    >
      <div className="flex min-h-7 items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <GitBranch className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
          <h3 id={state.headingId} className="text-sm font-medium leading-none">
            Condition
          </h3>
          {state.ruleCountLabel && (
            <span
              data-testid="condition-rule-count"
              className="rounded bg-muted px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground"
            >
              {state.ruleCountLabel}
            </span>
          )}
        </div>
        {!state.readOnly && !state.empty && !state.unsupported && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={state.clear}
            aria-label="Clear condition"
            className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive"
          >
            Clear
          </Button>
        )}
      </div>

      {state.unsupported ? (
        <div
          data-testid="condition-unsupported"
          className="flex flex-col items-start gap-2 rounded-md border bg-muted/40 p-2.5 text-xs"
        >
          <p className="text-muted-foreground">
            This condition uses parts the builder can’t edit, so it is kept exactly as it is.
          </p>
          <code className="block break-all font-mono text-foreground">{state.unsupported.cel}</code>
          {!state.readOnly && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 text-xs"
              onClick={state.startOver}
            >
              Start over
            </Button>
          )}
        </div>
      ) : state.empty ? (
        <div
          data-testid="condition-empty"
          className="flex flex-wrap items-center gap-1.5 rounded-md border border-dashed border-border p-2.5"
        >
          <p className="basis-full text-xs text-muted-foreground">
            No condition — this edge is always taken.
          </p>
          {!state.readOnly && <AddParts group={state.root} state={state} />}
        </div>
      ) : (
        <div
          role="group"
          aria-label={state.root.labels.group}
          data-testid="condition-expression"
          className="flex flex-wrap items-center gap-1.5 rounded-md border border-border bg-muted/30 p-2"
        >
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            when
          </span>
          <GroupParts group={state.root} state={state} />
        </div>
      )}

      {!state.unsupported && <ConditionPreviewPanel state={state} />}

      <datalist id={state.fieldListId}>
        {state.fieldSuggestions.map((field) => (
          <option key={field} value={field} />
        ))}
      </datalist>
    </section>
  );
}
