<script setup lang="ts">
import {computed, nextTick, reactive, ref} from 'vue';
import {Banner} from '@syntrofic/core/Banner';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';
import {CheckboxList, CheckboxListItem} from '@syntrofic/core/CheckboxList';
import {Divider} from '@syntrofic/core/Divider';
import {FormLayout} from '@syntrofic/core/FormLayout';
import {Grid} from '@syntrofic/core/Grid';
import {Layout, LayoutContent, LayoutFooter, LayoutHeader} from '@syntrofic/core/Layout';
import {MetadataList, MetadataListItem} from '@syntrofic/core/MetadataList';
import {NumberInput} from '@syntrofic/core/NumberInput';
import {RadioList, RadioListItem} from '@syntrofic/core/RadioList';
import {SelectableCard} from '@syntrofic/core/SelectableCard';
import {Selector} from '@syntrofic/core/Selector';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {Step, Stepper} from '@syntrofic/core/Stepper';
import {Switch} from '@syntrofic/core/Switch';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextArea} from '@syntrofic/core/TextArea';
import {TextInput} from '@syntrofic/core/TextInput';
import {useToast} from '@syntrofic/core/Toast';
import {useMediaQuery} from '../shared/composables';
import {ADDONS, PLANS, REGIONS, ROLE_LABELS, STEPS, TAKEN_SLUGS} from './data';

const step = ref(0);
const attempted = reactive(new Set<number>());
const form = ref<HTMLElement | null>(null);
const isNarrow = useMediaQuery('(max-width: 640px)');
const fields = reactive({
  name: 'Northwind Robotics', slug: 'northwind-robotics', region: 'us-east' as string | null, visibility: 'invite',
  invites: 'amara.diallo@northwind.dev\nfelix.tran@northwind.dev\nrosa.marchetti@northwind.dev',
  role: 'member', sendNow: true, inviteNote: '', planId: 'growth', seats: 8 as number | null,
  addons: ['audit'], digest: true, acceptedTerms: false,
});
const toast = useToast();
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;
const emails = computed(() => fields.invites.split(/[\n,]/).map(email => email.trim()).filter(Boolean));
const invalidEmails = computed(() => emails.value.filter(email => !EMAIL_PATTERN.test(email)));
const plan = computed(() => PLANS.find(option => option.id === fields.planId) ?? PLANS[0]!);
const addonCostPerSeat = computed(() => ADDONS.filter(option => fields.addons.includes(option.id)).reduce((sum, option) => sum + option.price, 0));
const monthlyTotal = computed(() => (plan.value.pricePerSeat + addonCostPerSeat.value) * (fields.seats ?? 0));
const money = (amount: number) => amount === 0 ? '$0' : `$${amount.toLocaleString()}`;
const isLastStep = computed(() => step.value === STEPS.length - 1);

const errorsByStep = computed<Array<Record<string, string>>>(() => {
  const workspace: Record<string, string> = {};
  if (!fields.name.trim()) workspace.name = 'Enter a name for the workspace.';
  if (!fields.slug.trim()) workspace.slug = 'Enter a URL for the workspace.';
  else if (!SLUG_PATTERN.test(fields.slug)) workspace.slug = 'Use lowercase letters, numbers, and hyphens, starting and ending with a letter or number.';
  else if (TAKEN_SLUGS.includes(fields.slug)) workspace.slug = `terrace.app/${fields.slug} is already taken.`;
  const team: Record<string, string> = {};
  if (invalidEmails.value.length) team.invites = `Not a valid email address: ${invalidEmails.value.join(', ')}`;
  const planStep: Record<string, string> = {};
  const seats = fields.seats ?? 0;
  if (seats < 1) planStep.seats = 'A workspace needs at least one seat.';
  else if (seats > plan.value.seatLimit) planStep.seats = `${plan.value.label} tops out at ${plan.value.seatLimit} seats. Choose a larger plan or reduce the seat count.`;
  else if (seats < emails.value.length + 1) planStep.seats = `You are inviting ${emails.value.length} ${emails.value.length === 1 ? 'person' : 'people'} plus yourself, so you need at least ${emails.value.length + 1} seats.`;
  const review: Record<string, string> = {};
  if (!fields.acceptedTerms) review.terms = 'Accept the terms to create the workspace.';
  return [workspace, team, planStep, review];
});
const shownErrors = (index: number) => attempted.has(index) ? errorsByStep.value[index] ?? {} : {};
const currentErrors = computed(() => shownErrors(step.value));
const outstanding = computed(() => STEPS.map((stage, index) => ({
  ...stage, index, issues: Object.values(shownErrors(index)),
})).filter(stage => stage.index !== step.value && stage.issues.length > 0));
function status(key: string) {
  const message = currentErrors.value[key];
  return message ? {type: 'error' as const, message} : undefined;
}
function focusError(key: string): void {
  void nextTick(() => form.value?.querySelector<HTMLElement>(`[data-field="${key}"] :is(input,textarea)`)?.focus());
}
function goNext(): void {
  attempted.add(step.value);
  const first = Object.keys(errorsByStep.value[step.value] ?? {})[0];
  if (first) { focusError(first); return; }
  if (isLastStep.value) {
    const broken = errorsByStep.value.findIndex(entry => Object.keys(entry).length);
    if (broken !== -1) {
      attempted.add(broken);
      step.value = broken;
      return;
    }
    toast({body: 'Demo: your workspace would be created here', uniqueID: 'create-workspace'});
    return;
  }
  step.value += 1;
}
function goSkip(): void {
  fields.invites = '';
  fields.inviteNote = '';
  step.value = Math.min(STEPS.length - 1, step.value + 1);
}
function goTo(index: number): void {
  if (index > step.value) attempted.add(step.value);
  step.value = index;
}
const visibilities: Record<string, string> = {invite: 'Invite only', domain: 'Same domain', open: 'Anyone'};
const joinReview = computed(() =>
  fields.visibility === 'invite' ? 'Invite only' : fields.visibility === 'domain' ? 'Anyone at northwind.dev' : 'Anyone with the link');
</script>

<template>
  <Layout height="fill" :content-width="720" :padding="5" default-has-dividers>
    <template #header>
      <LayoutHeader :has-divider="false">
        <VStack :gap="isNarrow ? 3 : 5">
          <HStack wrap="wrap" :gap="3" vAlign="center">
            <StackItem size="fill">
              <Heading :level="1">Create workspace</Heading>
            </StackItem>
            <Button label="Cancel" variant="ghost"
              @click="toast({body: 'Demo: leaving workspace setup would return you to the app here', uniqueID: 'cancel-workspace'})" />
          </HStack>
          <Stepper :active-step="step" orientation="horizontal" :onStepClick="goTo" label="Create workspace progress"
            density="balanced" indicator-position="on-track">
            <Step v-for="(stage, index) in STEPS" :key="stage.label" :step="index" :label="stage.label"
              :is-optional="'isOptional' in stage ? stage.isOptional : undefined" />
          </Stepper>
        </VStack>
      </LayoutHeader>
    </template>
    <template #content>
      <LayoutContent role="main">
        <div ref="form">
          <VStack v-if="step === 0" :gap="5">
            <VStack :gap="1">
              <Heading :level="2">Workspace details</Heading>
              <Text type="supporting" color="secondary">
                Name your workspace and pick where its data lives. The region is permanent — moving data later means a migration.
              </Text>
            </VStack>
            <FormLayout default-optionality="optional">
              <div data-field="name">
                <TextInput v-model:value="fields.name" label="Workspace name" is-required placeholder="Acme Inc." :status="status('name')" />
              </div>
              <div data-field="slug">
                <TextInput v-model:value="fields.slug" label="Workspace URL" is-required placeholder="acme"
                  :description="`terrace.app/${fields.slug.trim() || 'your-workspace'}`" :status="status('slug')" />
              </div>
              <Selector v-model:value="fields.region" label="Data region" :options="REGIONS"
                description="Where projects, files, and audit logs are stored at rest." />
              <RadioList v-model:value="fields.visibility" label="Who can join">
                <RadioListItem value="invite" label="Invite only" description="People join only when an admin invites them." />
                <RadioListItem value="domain" label="Same domain" description="Anyone with a verified @northwind.dev address can join without an invite." />
                <RadioListItem value="open" label="Anyone" description="Anyone with the workspace link can request to join." />
              </RadioList>
            </FormLayout>
          </VStack>

          <VStack v-else-if="step === 1" :gap="5">
            <VStack :gap="1">
              <Heading :level="2">Invite your team</Heading>
              <Text type="supporting" color="secondary">
                Teammates get an email when the workspace is created. You can skip this and invite people later from settings.
              </Text>
            </VStack>
            <FormLayout default-optionality="optional">
              <div data-field="invites">
                <TextArea v-model:value="fields.invites" label="Email addresses" :rows="4"
                  placeholder="jordan@acme.com&#10;priya@acme.com"
                  description="One address per line, or separate them with commas."
                  :status="status('invites') ?? (emails.length > 0
                    ? {type: 'success', message: `${emails.length} ${emails.length === 1 ? 'address' : 'addresses'} ready to invite.`}
                    : undefined)" />
              </div>
              <RadioList v-model:value="fields.role" label="Default role for invitees"
                description="Each person's role can be changed individually after they join.">
                <RadioListItem value="admin" label="Admin" description="Manage billing, members, and workspace settings." />
                <RadioListItem value="member" label="Member" description="Create and edit projects. No access to admin settings." />
                <RadioListItem value="guest" label="Guest" description="View and comment on projects they are added to." />
              </RadioList>
              <Divider />
              <Switch v-model:value="fields.sendNow" label="Send invites as soon as the workspace is created"
                label-position="start" label-spacing="spread" />
              <TextArea v-if="fields.sendNow" v-model:value="fields.inviteNote" label="Add a note to the invite" :rows="2"
                :max-length="280" placeholder="We're moving planning off email — join us here." />
            </FormLayout>
          </VStack>

          <VStack v-else-if="step === 2" :gap="5">
            <VStack :gap="1">
              <Heading :level="2">Choose a plan</Heading>
              <Text type="supporting" color="secondary">
                Billed monthly per seat. Change plans or add capabilities at any time from workspace settings.
              </Text>
            </VStack>
            <FormLayout default-optionality="optional">
              <Text type="label">Plan</Text>
              <Grid :columns="{minWidth: 200}" :gap="3">
                <SelectableCard v-for="option in PLANS" :key="option.id" :label="`${option.label} plan`"
                  :is-selected="fields.planId === option.id" :padding="4" @update:is-selected="fields.planId = option.id">
                  <VStack :gap="2">
                    <HStack :gap="2" vAlign="center" h-align="between">
                      <Text type="label">{{ option.label }}</Text>
                      <Badge v-if="option.id === 'growth'" variant="success" label="Recommended" />
                    </HStack>
                    <Text type="large" weight="bold">{{ option.pricePerSeat === 0 ? 'Free' : `${money(option.pricePerSeat)}/seat` }}</Text>
                    <Text type="supporting" color="secondary">{{ option.description }}</Text>
                  </VStack>
                </SelectableCard>
              </Grid>
              <div data-field="seats">
                <NumberInput v-model:value="fields.seats" label="Seats" :min="1" :max="plan.seatLimit" is-integer-only
                  :description="`Includes you. ${plan.label} allows up to ${plan.seatLimit}.`" :status="status('seats')" />
              </div>
              <CheckboxList v-model:value="fields.addons" label="Add-ons" description="Billed per seat alongside the plan.">
                <CheckboxListItem v-for="addon in ADDONS" :key="addon.id" :value="addon.id"
                  :label="`${addon.label} — ${money(addon.price)}/seat`" :description="addon.description" />
              </CheckboxList>
              <Divider />
              <Switch v-model:value="fields.digest" label="Weekly usage digest"
                description="Email admins a summary of seats and activity every Monday." label-position="start" label-spacing="spread" />
            </FormLayout>
            <Card variant="muted" :padding="5">
              <HStack :gap="3" vAlign="center" h-align="between">
                <VStack :gap="0.5">
                  <Text type="label">Estimated monthly cost</Text>
                  <Text type="supporting" color="secondary">
                    {{ fields.seats }} {{ fields.seats === 1 ? 'seat' : 'seats' }} × {{ money(plan.pricePerSeat + addonCostPerSeat) }}{{ addonCostPerSeat > 0 ? ` (${money(plan.pricePerSeat)} plan + ${money(addonCostPerSeat)} add-ons)` : '' }}
                  </Text>
                </VStack>
                <Text type="display-3">{{ money(monthlyTotal) }}</Text>
              </HStack>
            </Card>
          </VStack>

          <VStack v-else :gap="5">
            <VStack :gap="1">
              <Heading :level="2">Review and create</Heading>
              <Text type="supporting" color="secondary">
                Nothing is saved until you create the workspace. Use the steps above to go back and edit.
              </Text>
            </VStack>
            <Banner v-if="outstanding.length" status="error" :collapsible="false"
              :title="`${outstanding.length} ${outstanding.length === 1 ? 'step needs' : 'steps need'} attention`">
              <VStack :gap="2">
                <VStack v-for="stage in outstanding" :key="stage.label" :gap="1">
                  <Text type="supporting">
                    <Text type="inherit" weight="bold">{{ stage.label }}</Text>: {{ stage.issues.join(' ') }}
                  </Text>
                </VStack>
                <HStack :gap="2">
                  <Button v-if="outstanding[0]" :label="`Go to ${outstanding[0].label}`" variant="secondary" size="sm"
                    @click="goTo(outstanding[0].index)" />
                </HStack>
              </VStack>
            </Banner>
            <MetadataList orientation="vertical">
              <MetadataListItem label="Workspace name">{{ fields.name.trim() || '—' }}</MetadataListItem>
              <MetadataListItem label="Workspace URL">terrace.app/{{ fields.slug.trim() || '—' }}</MetadataListItem>
              <MetadataListItem label="Data region">{{ REGIONS.find(region => region.value === fields.region)?.label ?? fields.region }}</MetadataListItem>
              <MetadataListItem label="Who can join">{{ joinReview }}</MetadataListItem>
              <MetadataListItem label="Invitations">
                {{ emails.length === 0 ? 'None' : `${emails.length} ${emails.length === 1 ? 'invitee' : 'invitees'} · ${ROLE_LABELS[fields.role]}` }}
              </MetadataListItem>
              <MetadataListItem label="Plan">{{ plan.label }} · {{ fields.seats }} seats</MetadataListItem>
              <MetadataListItem label="Add-ons">
                {{ fields.addons.length === 0 ? 'None' : ADDONS.filter(addon => fields.addons.includes(addon.id)).map(addon => addon.label).join(', ') }}
              </MetadataListItem>
              <MetadataListItem label="Estimated monthly cost">
                {{ money(monthlyTotal) }} · {{ fields.seats }} {{ fields.seats === 1 ? 'seat' : 'seats' }}
              </MetadataListItem>
            </MetadataList>
            <Divider />
            <div data-field="terms">
              <CheckboxInput :value="fields.acceptedTerms" :status="status('terms')"
                label="I agree to the Terms of Service and the Data Processing Addendum"
                @update:value="fields.acceptedTerms = $event === true" />
            </div>
          </VStack>
        </div>
      </LayoutContent>
    </template>
    <template #footer>
      <LayoutFooter>
        <HStack wrap="wrap" :gap="3" vAlign="center">
          <StackItem size="fill" :style="{flexBasis: 0}">
            <Button v-if="'isOptional' in STEPS[step]! && STEPS[step]!.isOptional" label="Skip" variant="ghost" @click="goSkip" />
          </StackItem>
          <Text type="supporting" color="secondary">{{ step + 1 }} of {{ STEPS.length }}</Text>
          <StackItem size="fill" :style="{flexBasis: 0, minWidth: 'fit-content'}">
            <HStack wrap="wrap" :gap="3" h-align="end">
              <Button label="Back" variant="secondary" :is-disabled="step === 0" @click="step = Math.max(0, step - 1)" />
              <Button :label="isLastStep ? 'Create workspace' : 'Next'" variant="primary" @click="goNext" />
            </HStack>
          </StackItem>
        </HStack>
      </LayoutFooter>
    </template>
  </Layout>
</template>
