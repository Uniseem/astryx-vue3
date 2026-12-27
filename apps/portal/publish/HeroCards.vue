<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates. MIT license.
// Shared product, reward and purchase cards for the two HeroFloatingCards layouts.
import { h, type Component } from 'vue'
import { Avatar } from '@syntrofic/core/Avatar'
import { Badge } from '@syntrofic/core/Badge'
import { Button } from '@syntrofic/core/Button'
import { Card } from '@syntrofic/core/Card'
import { ChatComposer, ChatSendButton } from '@syntrofic/core/Chat'
import { ProgressBar } from '@syntrofic/core/ProgressBar'
import { RadioList, RadioListItem } from '@syntrofic/core/RadioList'
import { HStack, VStack } from '@syntrofic/core/Stack'
import { Heading, Text } from '@syntrofic/core/Text'
import { shellIcon } from '../../templates/shared/shellIcons'
import type { HOME_THEMES } from '../data/homeThemes'

defineProps<{ slide: (typeof HOME_THEMES)[number]; stack?: boolean; entering?: boolean }>()
const sparkle = () => h(shellIcon('SparklesIcon') as Component, { width: 12, height: 12, 'stroke-width': 2 })
const Composer = () =>
  h(ChatComposer, {
    value: '',
    placeholder: 'How can I help?',
    class: 'reel-composer',
    onSubmit: () => {},
    sendButton: () => h(ChatSendButton, { isDisabled: false }),
    footerActions: () =>
      h(Button, {
        variant: 'secondary',
        size: 'md',
        isIconOnly: true,
        label: 'Add attachment',
        icon: h(shellIcon('AddIcon') as Component, { width: 16, height: 16, 'stroke-width': 2 }),
      }),
  })
</script>
<template>
  <div
    :class="stack ? 's-hero-collage' : 's-hero__floating-cards'"
    aria-hidden="true"
    inert
    :data-entering="!stack && entering ? 'waiting' : undefined"
  >
    <div class="reel-product">
      <Card :padding="4" class="reel-card">
        <VStack :gap="4" class="reel-body">
          <VStack :gap="1">
            <Heading :level="2">{{ slide.main.name }}</Heading>
            <Text type="body" color="secondary" class="s-hero-collage__clamp2">{{
              slide.main.description
            }}</Text>
          </VStack>
          <div :class="stack ? 's-hero-collage__image-fill' : 'reel-image'">
            <img :src="slide.main.image" alt="" fetchpriority="high" />
            <div v-if="!stack" class="reel-chat"><Composer /></div>
          </div>
        </VStack>
      </Card>
    </div>
    <div class="reel-reward">
      <Card :padding="0" class="reel-card s-hero-collage__reward-card">
        <div :class="stack ? 's-hero-collage__reward-image' : 'reel-image'">
          <img :src="slide.feature.image" alt="" />
        </div>
        <div class="s-hero-collage__reward-footer">
          <VStack :gap="2">
            <HStack :gap="2" hAlign="between" vAlign="center">
              <Text type="body" weight="semibold">Points</Text>
              <Text type="supporting" color="secondary">{{ slide.points }}/{{ slide.total }}</Text>
            </HStack>
            <ProgressBar
              label="Points"
              :is-label-hidden="true"
              :value="slide.points"
              :max="slide.total"
              variant="accent"
            />
            <HStack :gap="2" vAlign="center" class="s-hero-collage__profile">
              <Avatar src="/website/hero/avatar-ami-pena.webp" name="Ami Pena" size="sm" />
              <Text type="supporting" color="secondary">Ami Pena</Text>
            </HStack>
          </VStack>
        </div>
      </Card>
    </div>
    <div :class="stack ? 's-hero-collage__side' : 'reel-side'">
      <Card :padding="3" class="reel-card reel-buy">
        <VStack :gap="3">
          <HStack :gap="3" vAlign="center">
            <div class="s-hero-collage__thumb"><img :src="slide.mini.image" alt="" /></div>
            <VStack :gap="1" class="s-hero-collage__full">
              <Heading :level="3">{{ slide.mini.name }}</Heading>
              <Text type="supporting" color="secondary" class="s-hero-collage__clamp1">{{
                slide.mini.description
              }}</Text>
            </VStack>
          </HStack>
          <Button variant="secondary" size="md" label="Add to cart" class="s-hero-collage__full" />
        </VStack>
      </Card>
      <Composer v-if="stack" />
      <div class="s-hero-collage__pills">
        <Card :padding="2" class="s-hero-collage__radio-pill reel-shipping">
          <RadioList label="Free shipping" :is-label-hidden="true" value="selected" size="sm">
            <RadioListItem label="Free shipping" value="selected" />
          </RadioList>
        </Card>
        <div class="reel-badge"><Badge variant="green" label="Limited time" :icon="sparkle" /></div>
      </div>
    </div>
  </div>
</template>
