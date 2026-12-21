<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router';
import { computed, watch, onMounted } from 'vue';

const route = useRoute();
const router = useRouter();
const newsStore = useNewsStore();

const category = computed(() => route.query.category as string | undefined);
const country = computed(() => (route.query.country as string) ?? '');
const currentPage = computed(() => {
  const p = Number(route.query.page);
  return !isNaN(p) && p > 0 ? p : 1;
});

// Fetch data on initial load
await newsStore.fetchNews({
  page: currentPage.value,
  category: category.value,
});

onMounted(() => {
  newsStore.setCountry('list-news', country.value, category.value);
});

// Handle page change from paginator
const paginationNews = async (page: number) => {
  if (page === currentPage.value) return;
  await router.push({
    query: {
      ...route.query,
      page: page > 1 ? String(page) : undefined,
    },
  });
  scrollToIdNews('news-list', 70);
};

// Watch for category and country changes -> reset to page 1
watch([category, country], async ([newCat, newCountry], [oldCat, oldCountry]) => {
  scrollToIdNews('news-list', 70);
  if (newCountry !== oldCountry) {
    newsStore.setCountry('list-news', newCountry, newCat);
  }
  if (route.query.page) {
    await router.push({
      query: {
        ...route.query,
        page: undefined,
      },
    });
  } else {
    await newsStore.fetchNews({ page: 1, category: newCat });
  }
});

// Watch for page query parameter changes
watch(currentPage, async (newPage, oldPage) => {
  if (newPage !== oldPage) {
    scrollToIdNews('news-list', 70);
    await newsStore.fetchNews({ page: newPage, category: category.value });
  }
});

const formattedCategory = computed(() => {
  if (!category.value) return '';
  return category.value
    ?.replace(/-/g, ' ')
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
});

const scrollToIdNews = (id: string, offset = 0) => {
  const el = document.getElementById(id);
  if (!el) return;

  const isMobile = window.innerWidth < 768;
  const finalOffset = isMobile ? offset : offset + 40;

  const top = el.getBoundingClientRect().top + window.scrollY;
  window.scrollTo({
    top: top - finalOffset,
    behavior: 'smooth',
  });
};
</script>

<template>
  <div>
    <PagesNewsHero class="md:mb-10" />
    <div id="news-list" class="container mx-auto w-full max-w-[1241px] px-4 pt-4 pb-40">
      <div v-if="formattedCategory" class="mb-5 bg-[#E9ECEF] p-5 text-center md:mb-10 lg:p-7">
        <h3 class="font-bold">{{ formattedCategory }}</h3>
      </div>

      <PagesNewsFilter type-news="list-news" class="md:mb-5" />

      <div class="flex flex-col gap-7 lg:flex-row">
        <div class="flex-1 lg:basis-[74%]">
          <PagesNewsList />

          <!-- Pagination: Mobile view -->
          <div v-if="newsStore.total > 0" class="mt-8 mb-10 flex flex-col items-center gap-3 lg:hidden">
            <p class="text-xs text-neutral-500">
              {{
                $t('pagination.showing_news', {
                  start: (currentPage - 1) * newsStore.limit + 1,
                  end: Math.min(currentPage * newsStore.limit, newsStore.total),
                  total: newsStore.total,
                })
              }}
            </p>
            <GlobalCustomPaginator
              :total-records="newsStore.total"
              :rows="newsStore.limit"
              :page="currentPage"
              :page-link-size="2"
              @page="(page: number) => paginationNews(page)"
            />
          </div>
        </div>

        <div class="space-y-6 lg:basis-[26%]">
          <PagesNewsSidebarCategory />
        </div>
      </div>

      <!-- Pagination: Desktop view -->
      <div v-if="newsStore.total > 0" class="mt-10 hidden flex-col items-center gap-3 lg:flex">
        <p class="text-sm text-neutral-500">
          {{
            $t('pagination.showing_news', {
              start: (currentPage - 1) * newsStore.limit + 1,
              end: Math.min(currentPage * newsStore.limit, newsStore.total),
              total: newsStore.total,
            })
          }}
        </p>
        <GlobalCustomPaginator
          :total-records="newsStore.total"
          :rows="newsStore.limit"
          :page="currentPage"
          :page-link-size="3"
          @page="(page: number) => paginationNews(page)"
        />
      </div>
    </div>
  </div>
</template>
