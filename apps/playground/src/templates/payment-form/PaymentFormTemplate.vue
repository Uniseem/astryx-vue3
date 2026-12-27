<script setup lang="ts">
import {computed, reactive, ref} from 'vue';
import {AlertDialog} from '@syntrofic/core/AlertDialog';
import {Badge} from '@syntrofic/core/Badge';
import {Banner} from '@syntrofic/core/Banner';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Center} from '@syntrofic/core/Center';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';
import {Collapsible} from '@syntrofic/core/Collapsible';
import {Divider} from '@syntrofic/core/Divider';
import {Grid} from '@syntrofic/core/Grid';
import {Icon} from '@syntrofic/core/Icon';
import {Layout, LayoutContent} from '@syntrofic/core/Layout';
import {Link} from '@syntrofic/core/Link';
import {NumberInput} from '@syntrofic/core/NumberInput';
import {RadioList, RadioListItem} from '@syntrofic/core/RadioList';
import {Section} from '@syntrofic/core/Section';
import {Selector} from '@syntrofic/core/Selector';
import {HStack, Stack, StackItem, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {TextArea} from '@syntrofic/core/TextArea';
import {TextInput} from '@syntrofic/core/TextInput';
import {Thumbnail} from '@syntrofic/core/Thumbnail';
import {useToast} from '@syntrofic/core/Toast';
import {useMediaQuery} from '../shared/composables';
import {CreditCardIcon, LockIcon, MobileIcon, ShieldIcon, ShippingIcon, SuccessIcon, WalletIcon} from '../shared/templateIcons';

const MONTHS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
const YEARS = Array.from({length: 12}, (_, index) => String(2025 + index));
const US_STATES = [
  'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware',
  'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa', 'Kansas', 'Kentucky',
  'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan', 'Minnesota', 'Mississippi',
  'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey', 'New Mexico',
  'New York', 'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania',
  'Rhode Island', 'South Carolina', 'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont',
  'Virginia', 'Washington', 'West Virginia', 'Wisconsin', 'Wyoming',
];
const ITEM_IMAGES: Record<string, string> = {
  '1': '/template-assets/light-product-1.png',
  '2': '/template-assets/light-product-4.png',
  '3': '/template-assets/light-product-5.png',
};
const ORDER_ITEMS = [
  {id: '1', name: 'Speckled Stoneware Mug', variant: 'Hand-thrown · 12 oz', price: 78, qty: 1, limited: false},
  {id: '2', name: 'Stoneware Dinner Plate', variant: 'Reactive glaze · 10 in', price: 72, qty: 1, limited: false},
  {id: '3', name: 'Cereal Bowl', variant: 'Speckled clay · 6 in', price: 80, qty: 1, limited: true},
];
const SUBTOTAL = 230;
const TAX = 18.4;
const fmt = (value: number) => `$${value.toFixed(2)}`;

const showToast = useToast();
const isMobile = useMediaQuery('(max-width: 767px)');
const fields = reactive({
  firstName: '', lastName: '', address: '', city: '', zip: '', state: '', phone: '',
  email: '', cardNumber: '', expiry: '', expYear: '', cvc: '', cardName: '',
  billingAddress: '', billingCity: '', billingZip: '', billingState: '',
  giftTo: '', giftFrom: '', giftMessage: '', promo: '',
});
const saveInfo = ref(false);
const emailOffers = ref(false);
const deliveryMethod = ref('standard');
const paymentMethod = ref('card');
const billingMatchesShipping = ref(true);
const addGiftMessage = ref(false);
const quantities = reactive<Record<string, number>>({'1': 1, '2': 1, '3': 1});
const submitted = ref(false);
const confirmRemove = ref<string>();

const problems = computed(() => ({
  firstName: !fields.firstName.trim() ? 'Required' : undefined,
  lastName: !fields.lastName.trim() ? 'Required' : undefined,
  address: !fields.address.trim() ? 'Required' : undefined,
  city: !fields.city.trim() ? 'Required' : undefined,
  zip: !fields.zip.trim() ? 'Required' : undefined,
  state: !fields.state ? 'Required' : undefined,
  email: !fields.email.trim() ? 'Required' : undefined,
  phone: !fields.phone.trim() ? 'Required' : undefined,
  expiry: !fields.expiry ? 'Required' : undefined,
  expYear: !fields.expYear ? 'Required' : undefined,
  cvc: !fields.cvc.trim() ? 'Required' : undefined,
  cardNumber: paymentMethod.value === 'card' && !fields.cardNumber.trim() ? 'Required' : undefined,
  cardName: paymentMethod.value === 'card' && !fields.cardName.trim() ? 'Required' : undefined,
  billingAddress: !billingMatchesShipping.value && !fields.billingAddress.trim() ? 'Required' : undefined,
  billingCity: !billingMatchesShipping.value && !fields.billingCity.trim() ? 'Required' : undefined,
  billingZip: !billingMatchesShipping.value && !fields.billingZip.trim() ? 'Required' : undefined,
  billingState: !billingMatchesShipping.value && !fields.billingState ? 'Required' : undefined,
}));
type ProblemKey = keyof typeof problems.value;
function error(key: ProblemKey) {
  const message = submitted.value ? problems.value[key] : undefined;
  return message ? {type: 'error' as const, message} : undefined;
}
function demo(text: string, id: string): void {
  showToast({body: `Demo: ${text}`, uniqueID: id});
}
function placeOrder(): void {
  submitted.value = true;
  if (Object.values(problems.value).some(Boolean)) return;
  demo('your order would be placed here', 'place-order');
}
const shippingCost = computed(() => deliveryMethod.value === 'expedited' ? 9.95 : 4.95);
const total = computed(() => SUBTOTAL + shippingCost.value + TAX);
const removeTarget = computed(() => ORDER_ITEMS.find(item => item.id === confirmRemove.value));
</script>

<template>
  <Layout height="fill">
    <template #content>
      <LayoutContent role="main" :padding="0">
        <Center axis="horizontal">
          <Section variant="transparent" :max-width="1100" width="100%" :padding="6">
            <VStack :gap="5">
              <VStack :gap="6">
                <VStack :gap="2">
                  <Text type="display-1" as="h1">Payment Request</Text>
                  <Text type="body" color="secondary">
                    Review your order and complete your purchase. All transactions are secured with 256-bit SSL encryption.
                  </Text>
                </VStack>
                <Divider />
              </VStack>

              <Stack :direction="isMobile ? 'vertical' : 'horizontal'" :wrap="isMobile ? 'nowrap' : 'wrap'" :gap="8" vAlign="start">
                <StackItem size="fill" :style="isMobile ? undefined : {flexBasis: 0, minWidth: 'min(100%, 320px)'}">
                  <VStack :gap="8">
                    <!-- Sign in -->
                    <VStack :gap="1">
                      <HStack :gap="2" h-align="between" vAlign="center">
                        <Text type="large" weight="bold">Sign in to check out</Text>
                        <Button label="Sign In" variant="secondary" size="sm"
                          @click="demo('sign-in would start here', 'sign-in')" />
                      </HStack>
                      <Text type="supporting" color="secondary">
                        Sign in to track your order and save your information for faster checkout.
                      </Text>
                    </VStack>

                    <!-- Contact Information -->
                    <VStack :gap="3">
                      <Text type="large" weight="bold">Contact Information</Text>
                      <TextInput size="lg" label="Email" placeholder="you@example.com"
                        :value="fields.email" @update:value="fields.email = $event" :status="error('email')" />
                      <CheckboxInput label="Email me with news and offers" :value="emailOffers" @update:value="emailOffers = $event === true" />
                    </VStack>

                    <!-- Shipping Information -->
                    <VStack :gap="3">
                      <Text type="large" weight="bold">Shipping Information</Text>
                      <Grid :columns="2" :gap="3">
                        <TextInput size="lg" label="First Name" placeholder="John"
                          :value="fields.firstName" @update:value="fields.firstName = $event" :status="error('firstName')" />
                        <TextInput size="lg" label="Last Name" placeholder="Doe"
                          :value="fields.lastName" @update:value="fields.lastName = $event" :status="error('lastName')" />
                      </Grid>
                      <TextInput size="lg" label="Address" placeholder="123 Main Street"
                        :value="fields.address" @update:value="fields.address = $event" :status="error('address')" />
                      <Grid :columns="2" :gap="3">
                        <TextInput size="lg" label="City" placeholder="New York"
                          :value="fields.city" @update:value="fields.city = $event" :status="error('city')" />
                        <TextInput size="lg" label="ZIP Code" placeholder="10001"
                          :value="fields.zip" @update:value="fields.zip = $event" :status="error('zip')" />
                      </Grid>
                      <Selector size="lg" label="State" placeholder="Select state" :options="US_STATES"
                        :value="fields.state" @update:value="fields.state = $event" :status="error('state')" />
                      <TextInput size="lg" label="Phone Number" placeholder="+1 (555) 123-4567"
                        label-tooltip="We use your phone number to provide shipping updates and contact you about your delivery if needed."
                        :value="fields.phone" @update:value="fields.phone = $event" :status="error('phone')" />
                      <CheckboxInput label="Save my information for a faster checkout" :value="saveInfo" @update:value="saveInfo = $event === true" />
                    </VStack>

                    <!-- Delivery -->
                    <VStack :gap="3">
                      <VStack :gap="1">
                        <Text type="large" weight="bold">Delivery</Text>
                        <Text type="supporting" color="secondary">
                          Please allow 1–3 business days processing time before your order ships.
                        </Text>
                      </VStack>
                      <RadioList label="Delivery method" :value="deliveryMethod" @update:value="deliveryMethod = $event as string">
                        <RadioListItem value="standard" label="Standard (3–7 business days)">
                          <template #end-content><Text type="body" weight="medium">$4.95</Text></template>
                        </RadioListItem>
                        <RadioListItem value="expedited" label="Expedited (1–2 business days)">
                          <template #end-content><Text type="body" weight="medium">$9.95</Text></template>
                        </RadioListItem>
                      </RadioList>
                    </VStack>

                    <!-- Payment Method -->
                    <VStack :gap="3">
                      <VStack :gap="1">
                        <Text type="large" weight="bold">Payment Method</Text>
                        <Text type="supporting" color="secondary">All transactions are secure and encrypted.</Text>
                      </VStack>
                      <Grid :columns="{minWidth: 140, max: 2}" :gap="3">
                        <Button label="PayPal" variant="secondary" size="lg"
                          @click="demo('PayPal checkout would start here', 'paypal')">
                          <template #icon><Icon :icon="WalletIcon" /></template>
                        </Button>
                        <Button label="Google Pay" variant="secondary" size="lg"
                          @click="demo('Google Pay checkout would start here', 'google-pay')">
                          <template #icon><Icon :icon="MobileIcon" /></template>
                        </Button>
                      </Grid>
                      <HStack :gap="3" vAlign="center">
                        <StackItem size="fill"><Divider /></StackItem>
                        <Text type="supporting" color="secondary">OR</Text>
                        <StackItem size="fill"><Divider /></StackItem>
                      </HStack>
                      <VStack :gap="3">
                        <HStack :gap="1.5" vAlign="center" wrap="wrap">
                          <Icon :icon="CreditCardIcon" color="secondary" />
                          <Badge label="Visa" />
                          <Badge label="Mastercard" />
                          <Badge label="Amex" />
                        </HStack>
                        <TextInput size="lg" label="Card Number" placeholder="1234 5678 9012 3456"
                          :value="fields.cardNumber" @update:value="fields.cardNumber = $event" :status="error('cardNumber')" />
                        <Grid :columns="3" :gap="3">
                          <Selector size="lg" label="Expiry Month" placeholder="MM" :options="MONTHS"
                            :value="fields.expiry" @update:value="fields.expiry = $event" :status="error('expiry')" />
                          <Selector size="lg" label="Expiry Year" placeholder="YY" :options="YEARS"
                            :value="fields.expYear" @update:value="fields.expYear = $event" :status="error('expYear')" />
                          <TextInput size="lg" label="CVC" placeholder="123"
                            label-tooltip="3-digit security code usually found on the back of your card. American Express cards have a 4-digit code located on the front."
                            :value="fields.cvc" @update:value="fields.cvc = $event" :status="error('cvc')" />
                        </Grid>
                        <TextInput size="lg" label="Name on Card" placeholder="John Doe"
                          :value="fields.cardName" @update:value="fields.cardName = $event" :status="error('cardName')" />
                        <CheckboxInput label="Use shipping address as billing address"
                          :value="billingMatchesShipping" @update:value="billingMatchesShipping = $event === true" />
                        <VStack v-if="!billingMatchesShipping" :gap="3">
                          <TextInput size="lg" label="Address" placeholder="123 Main Street"
                            :value="fields.billingAddress" @update:value="fields.billingAddress = $event" :status="error('billingAddress')" />
                          <Grid :columns="2" :gap="3">
                            <TextInput size="lg" label="City" placeholder="New York"
                              :value="fields.billingCity" @update:value="fields.billingCity = $event" :status="error('billingCity')" />
                            <TextInput size="lg" label="ZIP Code" placeholder="10001"
                              :value="fields.billingZip" @update:value="fields.billingZip = $event" :status="error('billingZip')" />
                          </Grid>
                          <Selector size="lg" label="State" placeholder="Select state" :options="US_STATES"
                            :value="fields.billingState" @update:value="fields.billingState = $event" :status="error('billingState')" />
                        </VStack>
                      </VStack>
                    </VStack>

                    <!-- Promo Code -->
                    <VStack :gap="3">
                      <Text type="large" weight="bold">Promo Code</Text>
                      <HStack :gap="2" vAlign="center">
                        <StackItem size="fill">
                          <TextInput size="lg" label="Promo code" is-label-hidden placeholder="Enter promo code"
                            :value="fields.promo" @update:value="fields.promo = $event" :control-style="{width: '100%'}" />
                        </StackItem>
                        <StackItem>
                          <Button label="Apply" variant="secondary" size="lg"
                            @click="demo('the promo code would be applied here', 'apply-promo')" />
                        </StackItem>
                      </HStack>
                    </VStack>

                    <!-- Gift Options -->
                    <VStack :gap="3">
                      <Text type="large" weight="bold">Gift Options</Text>
                      <CheckboxInput label="Add a gift message" :value="addGiftMessage" @update:value="addGiftMessage = $event === true" />
                      <VStack v-if="addGiftMessage" :gap="3">
                        <Grid :columns="2" :gap="3">
                          <TextInput size="lg" label="To" is-label-hidden placeholder="To"
                            :value="fields.giftTo" @update:value="fields.giftTo = $event" />
                          <TextInput size="lg" label="From" is-label-hidden placeholder="From"
                            :value="fields.giftFrom" @update:value="fields.giftFrom = $event" />
                        </Grid>
                        <TextArea label="Gift message" is-label-hidden placeholder="Write something here"
                          :value="fields.giftMessage" @update:value="fields.giftMessage = $event" />
                      </VStack>
                    </VStack>

                    <!-- Trust bar + CTAs + policy links -->
                    <VStack :gap="4">
                      <HStack :gap="5" h-align="center" wrap="wrap">
                        <HStack :gap="1" vAlign="center">
                          <Icon :icon="ShieldIcon" size="sm" color="secondary" />
                          <Text type="supporting" color="secondary">Secure Payment</Text>
                        </HStack>
                        <HStack :gap="1" vAlign="center">
                          <Icon :icon="LockIcon" size="sm" color="secondary" />
                          <Text type="supporting" color="secondary">SSL Encrypted</Text>
                        </HStack>
                        <HStack :gap="1" vAlign="center">
                          <Icon :icon="SuccessIcon" size="sm" color="secondary" />
                          <Text type="supporting" color="secondary">Free Returns</Text>
                        </HStack>
                      </HStack>
                      <VStack :gap="2">
                        <Button label="Place Order" variant="primary" size="lg" :style="{width: '100%'}" @click="placeOrder" />
                        <Button label="Continue Shopping" variant="secondary" size="lg" :style="{width: '100%'}"
                          @click="demo('the store would open here', 'continue-shopping')" />
                      </VStack>
                      <Divider />
                      <HStack :gap="4" vAlign="center">
                        <Link href="#" type="supporting" @click.prevent>Refund policy</Link>
                        <Link href="#" type="supporting" @click.prevent>Privacy policy</Link>
                        <Link href="#" type="supporting" @click.prevent>Terms of service</Link>
                        <Link href="#" type="supporting" @click.prevent>Cancellations</Link>
                      </HStack>
                    </VStack>
                  </VStack>
                </StackItem>

                <StackItem size="fill" :style="isMobile
                  ? {order: -1}
                  : {flexBasis: 0, minWidth: 'min(100%, 300px)', position: 'sticky', top: 'var(--spacing-4)', alignSelf: 'flex-start'}">
                  <Card :padding="5">
                    <VStack :gap="4">
                      <Collapsible trigger="Order Summary" :default-is-open="true">
                        <VStack :gap="4" :style="{paddingBlockStart: 'var(--spacing-2)'}">
                          <VStack v-for="item in ORDER_ITEMS" :key="item.id" :gap="3">
                            <HStack :gap="3" vAlign="start">
                              <Thumbnail :src="ITEM_IMAGES[item.id]" :alt="item.name" />
                              <StackItem size="fill">
                                <VStack :gap="1">
                                  <HStack :gap="2" h-align="between" vAlign="start" wrap="wrap">
                                    <HStack :gap="2" vAlign="center" wrap="wrap" max-width="100%" :style="{flexBasis: 0, flexGrow: 1}">
                                      <Text type="body" weight="medium">{{ item.name }}</Text>
                                      <Badge v-if="item.limited" variant="green" label="LIMITED EDITION" />
                                    </HStack>
                                    <Text type="body" weight="bold" :style="{marginInlineStart: 'auto'}">{{ fmt(item.price) }}</Text>
                                  </HStack>
                                  <Text type="supporting" color="secondary">{{ item.variant }}</Text>
                                  <HStack :gap="2" vAlign="center">
                                    <NumberInput label="Qty" is-label-hidden :min="1" :max="10" is-integer-only
                                      :value="quantities[item.id] ?? item.qty"
                                      @update:value="quantities[item.id] = $event" />
                                    <Link type="supporting" @click.prevent="confirmRemove = item.id">Remove</Link>
                                    <Link type="supporting"
                                      @click.prevent="demo('this item would be saved for later here', 'save-for-later')">Save</Link>
                                  </HStack>
                                </VStack>
                              </StackItem>
                            </HStack>
                            <Divider />
                          </VStack>
                          <VStack :gap="3">
                            <Text type="large" weight="bold">Order Total</Text>
                            <VStack :gap="2">
                              <HStack h-align="between" vAlign="center">
                                <Text type="body" color="secondary">Subtotal</Text>
                                <Text type="body">{{ fmt(SUBTOTAL) }}</Text>
                              </HStack>
                              <HStack h-align="between" vAlign="center">
                                <Text type="body" color="secondary">Shipping</Text>
                                <Text type="body">{{ fmt(shippingCost) }}</Text>
                              </HStack>
                              <HStack h-align="between" vAlign="center">
                                <Text type="body" color="secondary">Tax</Text>
                                <Text type="body">{{ fmt(TAX) }}</Text>
                              </HStack>
                            </VStack>
                            <Divider />
                            <HStack h-align="between" vAlign="center">
                              <Text type="large" weight="bold">Total</Text>
                              <Text type="large" weight="bold">{{ fmt(total) }}</Text>
                            </HStack>
                            <Banner status="info" title="Free shipping on orders over $300">
                              <template #icon><Icon :icon="ShippingIcon" size="sm" /></template>
                            </Banner>
                          </VStack>
                        </VStack>
                      </Collapsible>
                    </VStack>
                  </Card>
                </StackItem>
              </Stack>
            </VStack>
          </Section>
        </Center>
      </LayoutContent>
    </template>
  </Layout>
  <AlertDialog :is-open="removeTarget != null" :title="`Remove ${removeTarget?.name ?? ''} from your cart?`"
    description="This demo won't change your cart." action-label="Remove"
    :onOpenChange="open => { if (!open) confirmRemove = undefined; }"
    :onAction="() => { const name = removeTarget?.name; confirmRemove = undefined; demo(`${name} would be removed from your cart here`, 'remove-item'); }" />
</template>
