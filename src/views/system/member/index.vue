<template>
  <div class="container">
    <page-card breadcrumb fullTable :isFullscreen="isFullscreen">
      <template #searchLeft>
        <a-space wrap>
          <a-input
            :style="{ width: '230px' }"
            v-model="formModel.keyword"
            placeholder="账号/姓名/昵称/手机/邮箱"
            allow-clear
            @press-enter="fetchData"
          />
          <a-select
            v-if="view !== 'merchant'"
            v-model="formModel.tenant_id"
            :options="tenantOptions"
            :style="{ width: '150px' }"
            :disabled="view === 'tenant'"
            placeholder="租户"
            @change="onTenantChange"
          />
          <a-select
            v-model="formModel.merchant_id"
            :options="merchantOptions"
            :style="{ width: '150px' }"
            :disabled="view === 'merchant'"
            placeholder="商户"
            @change="fetchData"
          />
          <a-select
            v-model="formModel.status"
            :options="statusOptions"
            :style="{ width: '100px' }"
            @change="fetchData"
          />
          <a-button type="primary" @click="fetchData">
            <template #icon><icon-search /></template>
            搜索
          </a-button>
          <a-button @click="reset">重置</a-button>
        </a-space>
      </template>
      <template #searchRight>
        <a-space>
          <a-tag :color="viewColor">{{ viewLabel }}</a-tag>
          <tabletool
            :showbtn="['refresh', 'selectdensity', 'fullscreen']"
            @refresh="fetchData"
            @selectdensity="(data: any) => (size = data)"
            @fullscreen="(data: any) => (isFullscreen = data)"
          ></tabletool>
        </a-space>
      </template>
      <template #table>
        <a-table
          row-key="id"
          :loading="loading"
          :pagination="pagination"
          :columns="(cloneColumns as TableColumnData[])"
          :data="renderData"
          :bordered="{ wrapper: true, cell: true }"
          :size="size"
          :scroll="{ x: '100%', y: '100%' }"
          @page-change="handlePageChange"
          @page-size-change="handlePageSizeChange"
        >
          <template #status="{ record }">
            <a-tag :color="record.status === 0 ? 'green' : 'red'">
              {{ record.status === 0 ? '正常' : '禁用' }}
            </a-tag>
          </template>
          <template #createtime="{ record }">{{ formatTime(record.createtime) }}</template>
          <template #logintime="{ record }">{{ formatTime(record.logintime) }}</template>
        </a-table>
      </template>
    </page-card>
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';
import useLoading from '@/hooks/loading';
import { getList, getScope } from '@/api/system/member';
import { useUserStore } from '@/store';
import type { TableColumnData } from '@arco-design/web-vue/es/table/interface';
import type { Pagination } from '@/types/global';
import cloneDeep from 'lodash/cloneDeep';
import { dayjs } from '@/utils/dayjs';
import { columns } from './data';
import { tabletool, SizeProps, statusOptions } from '/@/components/tabletool';

const userStore = useUserStore();
// 踩坑注释：视角以后端 getScope 返回的 view 为准（来自 JWT ctx），不要用路由或菜单推断。
// 商户视角的归属由后端强制，前端只负责锁定展示。
const scope = ref<any>({
  view: 'platform',
  tenant_id: -1,
  merchant_id: -1,
  tenants: [],
  merchants: [],
});
const view = computed(() => scope.value.view || 'platform');
const viewLabel = computed(
  () => ({ platform: '平台视角', tenant: '租户视角', merchant: '商户视角' } as any)[view.value] || '平台视角'
);
const viewColor = computed(() => ({ platform: 'purple', tenant: 'arcoblue', merchant: 'green' } as any)[view.value]);

const isFullscreen = ref(false);
const { loading, setLoading } = useLoading(true);
const renderData = ref<any[]>([]);
const cloneColumns = ref<TableColumnData[]>([]);
const size = ref<SizeProps>('large');

const pagination = reactive<Pagination & { showTotal: boolean; showPageSize: boolean }>({
  current: 1,
  pageSize: 10,
  total: 0,
  showTotal: true,
  showPageSize: true,
});

// -1 = 全部；0 是合法值（平台直属 / 未归属商户），不能用 >0 判断
const generateFormModel = () => ({
  keyword: '',
  tenant_id: -1,
  merchant_id: -1,
  status: '',
});
const formModel = ref(generateFormModel());

const tenantOptions = computed(() => {
  const list: any[] = [];
  if (view.value === 'platform') {
    list.push({ label: '全部租户', value: -1 }, { label: '平台直属', value: 0 });
  }
  for (const t of scope.value.tenants || []) {
    list.push({ label: t.name || t.code || `租户${t.id}`, value: t.id });
  }
  return list;
});

const merchantOptions = computed(() => {
  let source: any[] = scope.value.merchants || [];
  if (view.value === 'platform' && formModel.value.tenant_id >= 0) {
    source = source.filter((m: any) => Number(m.tenant_id) === Number(formModel.value.tenant_id));
  }
  const list: any[] = [];
  if (view.value !== 'merchant') {
    list.push({ label: '全部商户', value: -1 }, { label: '未归属商户', value: 0 });
  }
  for (const m of source) {
    list.push({ label: m.name || m.code || `商户${m.id}`, value: m.id });
  }
  return list;
});

const formatTime = (value: any) => {
  if (!value) return '-';
  if (typeof value === 'number') return dayjs(value * 1000).format('YYYY-MM-DD HH:mm');
  return dayjs(String(value).replace(' ', 'T')).format('YYYY-MM-DD HH:mm');
};

const fetchData = async () => {
  setLoading(true);
  try {
    const data = await getList({
      page: pagination.current,
      pageSize: pagination.pageSize,
      ...formModel.value,
    });
    renderData.value = data.items || [];
    pagination.current = data.page || 1;
    pagination.total = data.total || 0;
  } catch {
    // 错误已由请求层拦截
  } finally {
    setLoading(false);
  }
};

const loadScope = async () => {
  try {
    const data = await getScope();
    scope.value = { ...scope.value, ...data };
    if (view.value === 'tenant') {
      formModel.value.tenant_id = Number(data.tenant_id);
    } else if (view.value === 'merchant') {
      formModel.value.tenant_id = Number(data.tenant_id);
      formModel.value.merchant_id = Number(data.merchant_id);
    }
  } catch {
    // 菜单脚本未执行时会 403；保持默认平台视角并尝试加载列表，便于排查
  }
  await fetchData();
};

const onTenantChange = () => {
  formModel.value.merchant_id = -1;
  pagination.current = 1;
  fetchData();
};

const reset = () => {
  formModel.value = generateFormModel();
  if (view.value === 'tenant') formModel.value.tenant_id = Number(scope.value.tenant_id);
  if (view.value === 'merchant') {
    formModel.value.tenant_id = Number(scope.value.tenant_id);
    formModel.value.merchant_id = Number(scope.value.merchant_id);
  }
  pagination.current = 1;
  fetchData();
};

const handlePageChange = (page: number) => {
  pagination.current = page;
  fetchData();
};
const handlePageSizeChange = (pageSize: number) => {
  pagination.pageSize = pageSize;
  pagination.current = 1;
  fetchData();
};

watch(
  () => columns,
  (val) => { cloneColumns.value = cloneDeep(val); },
  { deep: true, immediate: true }
);

// info() 异步回填 user_type；身份变化时重新取筛选范围
watch(
  () => userStore.user_type,
  (val, old) => { if (val && val !== old) loadScope(); }
);

onMounted(loadScope);
</script>

<script lang="ts">
export default {
  name: 'member',
};
</script>
