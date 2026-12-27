<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Collapsible, CollapsibleGroup, Link, Stack, Text} from '@syntrofic/core';

/**
 * Type sizing, because an FAQ is the case that gets it wrong most often.
 *
 * The trigger's own type is `large` (17px semibold) — right for a settings
 * page where each Collapsible is a section heading, too heavy for a list of
 * ten questions, where every row would read as a heading and none would read
 * as more important than the next.
 *
 * The trigger takes a ReactNode, so a question sets its own type: body at
 * semibold. Question and answer then share one size and separate on weight
 * and color instead — the hierarchy an FAQ actually wants. Answers are
 * `secondary`, which keeps the scannable column of questions primary.
 */
function q(content: string) {
  return h(Text, { type: "body", weight: "semibold" }, { default: () => [content] });
}
function a(content: string) {
  return h(Text, { type: "body", color: "secondary" }, { default: () => [content] });
}
export default defineComponent({
  name: "CollapsibleDividedAccordion",
  setup() {
    return () => (h(Stack, { gap: 3, maxWidth: 560 }, { default: () => [
            h(Text, { type: "label" }, { default: () => ["Billing and plans"] }),
            h(CollapsibleGroup, { type: "single", hasDividers: true, defaultValue: "proration" }, { default: () => [
                    h(Collapsible, { value: "proration" }, {
                        trigger: () => q("How is my bill prorated when I change plans mid-cycle?"),
                        default: () => [h(Stack, { gap: 2 }, { default: () => [
                                    a("Upgrades take effect immediately and we charge the difference for the days remaining in the cycle. Downgrades take effect at the next renewal, so you keep the higher tier until the period you already paid for runs out."),
                                    a("Seat changes work the same way: added seats are prorated to the day, removed seats free up at renewal.")
                                ] })] }),
                    h(Collapsible, { value: "username" }, {
                        trigger: () => q("Can I change my username?"),
                        default: () => [a("Once every 30 days, from your profile settings. Old links keep working — we redirect them for a year.")] }),
                    h(Collapsible, { value: "cancel" }, {
                        trigger: () => q("What happens to my data if I cancel?"),
                        default: () => [h(Stack, { gap: 2 }, { default: () => [
                                    a("Your workspace goes read-only at the end of the billing period. Nothing is deleted for 30 days, so reactivating inside that window restores everything exactly as it was."),
                                    a("After 30 days the workspace and its backups are permanently removed. Export first if you want a copy — an export covers documents, comments, and version history."),
                                    h(Link, { href: "#export", isStandalone: true, hasUnderline: true }, { default: () => ["How to export your workspace"] })
                                ] })] }),
                    h(Collapsible, { value: "discounts" }, {
                        trigger: () => q("Do you offer discounts for non-profits or education?"),
                        default: () => [a("Yes — 50% off any paid plan for registered non-profits and accredited schools. Email your documentation and we usually apply it within two business days.")] })
                ] })
        ] }));
  },
});
</script>
