<script lang="ts">
import {
  defineComponent, h, onBeforeUnmount, onErrorCaptured, onMounted, ref,
  type PropType,
} from 'vue';

// Gallery showcase resolvers: names map to real render functions (h() trees)
// ported verbatim from upstream generated/showcases/*.tsx. These take
// precedence over any static serialization because function-valued props,
// inline svg icons, and imperative state cannot be expressed in JSON.
import {galleryShowcaseResolvers} from './components/gallery/galleryShowcases';

export default defineComponent({
  name: 'WebsiteFixturePreview',
  props: {
    name: {type: String as PropType<string>, required: true},
  },
  setup(props) {
    const host = ref<HTMLElement | null>(null);
    const failed = ref(false);
    const resolver = galleryShowcaseResolvers[props.name];
    const ready = ref(false);
    let observer: IntersectionObserver | undefined;

    function load() {
      ready.value = true;
    }

    onErrorCaptured(() => {
      failed.value = true;
      return false;
    });

    onMounted(() => {
      if (typeof IntersectionObserver === 'undefined' || host.value == null) {
        load();
        return;
      }
      observer = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        observer?.disconnect();
        load();
      }, {rootMargin: '300px'});
      observer.observe(host.value);
    });
    onBeforeUnmount(() => {
      observer?.disconnect();
    });

    return () => h('div', {ref: host, class: 's-fixture-preview'}, [
      failed.value ? h('span', {class: 's-component-tile__fallback'}, 'Preview unavailable') : null,
      failed.value || !ready.value ? null : resolver != null ? resolver() : null,
    ]);
  },
});
</script>
