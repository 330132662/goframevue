<template>
  <div class="custom-runlog">
    <!-- 左侧：日期文件树 -->
    <div class="log-tree-panel">
      <div class="panel-title">日志日期</div>
      <a-spin :loading="treeLoading" style="width:100%">
        <template v-if="treeData.length > 0">
          <a-tree
            :data="treeData"
            :selected-keys="selectedDate ? [selectedDate] : []"
            :default-expanded-keys="defaultExpandedKeys"
            field-names="treeFieldNames"
            block-node
            @select="handleTreeSelect"
          />
        </template>
        <a-empty v-else description="暂无日志文件" />
      </a-spin>
    </div>

    <!-- 右侧：日志列表 -->
    <div class="log-list-panel">
      <div class="table-toolbar flex flex-between">
        <div class="left">
          <a-space>
            <a-select v-model="formModel.level" :options="levelOptions" placeholder="全部级别" :style="{width:'130px'}" allow-clear @change="fetchData" />
            <a-input v-model="formModel.keyword" placeholder="关键字（多词空格分隔）" :style="{width:'260px'}" allow-clear @press-enter="fetchData">
              <template #prefix><icon-search /></template>
            </a-input>
            <a-button type="primary" @click="fetchData">
              <template #icon><icon-search /></template>
              搜索
            </a-button>
            <a-button @click="reset">重置</a-button>
          </a-space>
        </div>
        <div class="right">
          <tabletool :showbtn="['refresh','fullscreen']" :columns="columns" :disabledColumnKeys="[]"
            @refresh="fetchData" @fullscreen="handleFullscreen" />
        </div>
      </div>

      <div class="table-container">
        <a-table
          row-key="__idx"
          :loading="loading"
          :pagination="pagination"
          :columns="cloneColumns"
          :data="renderData"
          :scroll="{ x: '100%', y: '100%', minWidth: 900 }"
          size="middle"
          :bordered="{ cell: true }"
          @page-change="handlePageChange"
          @page-size-change="handlePageSizeChange"
        >
          <template #level="{ record }">
            <a-tag v-if="record.level" :color="levelColor(record.level)" :style="{ fontWeight: 600 }">
              {{ record.level }}
            </a-tag>
            <span v-else style="color:var(--color-text-4)">-</span>
          </template>
          <template #traceid="{ record }">
            <span v-if="record.traceid" class="traceid">{{ record.traceid }}</span>
            <span v-else style="color:var(--color-text-4)">-</span>
          </template>
          <template #content="{ record }">
            <pre class="log-content">{{ record.content }}</pre>
          </template>
        </a-table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, watch, nextTick, computed } from 'vue';
import { Message } from '@arco-design/web-vue';
import useLoading from '@/hooks/loading';
import type { TableColumnData } from '@arco-design/web-vue/es/table/interface';
import { Pagination } from '@/types/global';
import { getRunLogTree, getRunLogList } from '../api';
import { tabletool } from '/@/components/tabletool';
import cloneDeep from 'lodash/cloneDeep';

defineProps({
  modelValue: { type: Boolean },
});
const emits = defineEmits(['update:modelValue']);
const { loading, setLoading } = useLoading(true);

// ==================== 左侧：日期文件树 ====================
const treeLoading = ref(false);
const treeRaw = ref<Record<string, Record<string, string[]>>>({});
const selectedDate = ref<string>(''); // Y-m-d，如 2026-11-30
const treeFieldNames = { key: 'key', title: 'title', children: 'children' };

// 把后端返回的 tree {year:{month:[day]}} 转成 Arco Tree 的 data
const treeData = computed<any[]>(() => {
  const years = Object.keys(treeRaw.value).sort((a, b) => b.localeCompare(a)); // 年份倒序
  return years.map((year) => {
    const months = Object.keys(treeRaw.value[year]).sort((a, b) => b.localeCompare(a)); // 月份倒序
    return {
      key: year,
      title: year + ' 年',
      children: months.map((month) => {
        const days = [...treeRaw.value[year][month]].sort((a, b) => b.localeCompare(a)); // 日期倒序
        return {
          key: `${year}-${month}`,
          title: month + ' 月',
          children: days.map((day) => ({
            key: `${year}-${month}-${day}`,
            title: day + ' 日',
            isLeaf: true,
          })),
        };
      }),
    };
  });
});

// 默认展开根节点
const defaultExpandedKeys = computed(() => Object.keys(treeRaw.value).sort((a, b) => b.localeCompare(a)));

const fetchTree = async () => {
  treeLoading.value = true;
  try {
    const data = await getRunLogTree();
    treeRaw.value = data.tree || {};
    // 后端返回的 latest_date 就是最新日期，默认选中
    if (data.latest_date) {
      selectedDate.value = data.latest_date;
    } else if (treeData.value.length > 0) {
      // 兜底：手动拼最新日期
      const latestYear = treeData.value[0].key;
      const latestMonth = treeData.value[0].children?.[0]?.key;
      const latestDay = treeData.value[0].children?.[0]?.children?.[0]?.key;
      if (latestYear && latestMonth && latestDay) {
        selectedDate.value = `${latestYear}-${latestMonth}-${latestDay}`;
      }
    }
  } catch (e) {
    // 后端已返回错误 message，defHttp 会自动提示
  } finally {
    treeLoading.value = false;
  }
};

const handleTreeSelect = (keys: string[]) => {
  if (keys.length === 0) return;
  const key = keys[0];
  // 只有叶子节点 (Y-m-d) 才触发数据加载
  if (/^\d{4}-\d{2}-\d{2}$/.test(key)) {
    selectedDate.value = key;
    fetchData();
  }
};

// ==================== 右侧：日志列表 ====================
const levelOptions = [
  { value: 'CRIT', label: 'CRIT 严重' },
  { value: 'ERRO', label: 'ERRO 错误' },
  { value: 'WARN', label: 'WARN 警告' },
  { value: 'NOTI', label: 'NOTI 通知' },
  { value: 'INFO', label: 'INFO 信息' },
  { value: 'DEBU', label: 'DEBU 调试' },
];

const generateFormModel = () => ({
  level: '',
  keyword: '',
});
const formModel = ref(generateFormModel());

const basePagination: Pagination = { current: 1, pageSize: 50 };
const pagination = reactive({ ...basePagination, showTotal: true, showPageSize: true });

const renderData = ref<any[]>([]);

const columns = ref<TableColumnData[]>([
  { title: '时间', dataIndex: 'time', width: 200, fixed: 'left', ellipsis: true },
  { title: '级别', dataIndex: 'level', width: 110 },
  { title: 'TraceID', dataIndex: 'traceid', width: 200, ellipsis: true },
  { title: '内容', dataIndex: 'content', slotName: 'content', ellipsis: false },
]);
const cloneColumns = ref<TableColumnData[]>([]);

const fetchData = async () => {
  if (!selectedDate.value) {
    return;
  }
  setLoading(true);
  try {
    const params = {
      date: selectedDate.value,
      level: formModel.value.level,
      keyword: formModel.value.keyword,
      page: pagination.current,
      pageSize: pagination.pageSize,
    };
    const data = await getRunLogList(params);
    renderData.value = (data.items || []).map((e: any, idx: number) => ({ ...e, __idx: `${e.time}-${idx}` }));
    pagination.total = data.total || 0;
  } catch {} finally {
    setLoading(false);
  }
};

const handlePageChange = (page: any) => {
  pagination.current = page;
  fetchData();
};
const handlePageSizeChange = (pageSize: any) => {
  pagination.pageSize = pageSize;
  pagination.current = 1;
  fetchData();
};
const reset = () => {
  formModel.value = generateFormModel();
  pagination.current = 1;
  fetchData();
};
const handleFullscreen = (data: boolean) => {
  emits('update:modelValue', data);
};

const levelColor = (lv: string) => {
  const map: Record<string, string> = {
    CRIT: 'red',
    ERRO: 'red',
    WARN: 'orange',
    NOTI: 'arcoblue',
    INFO: 'green',
    DEBU: 'gray',
  };
  return map[lv] || 'gray';
};

// ==================== 生命周期 ====================
onMounted(async () => {
  await fetchTree();
  if (selectedDate.value) {
    fetchData();
  }
});

watch(
  () => columns.value,
  (val) => {
    cloneColumns.value = cloneDeep(val);
  },
  { deep: true, immediate: true }
);
</script>

<style lang="less" scoped>
@import '@/assets/style/fulltable.less';

.custom-runlog {
  width: 100%;
  height: 100%;
  display: flex;
  gap: 12px;
  overflow: hidden;

  .log-tree-panel {
    width: 220px;
    flex-shrink: 0;
    background: var(--color-bg-2);
    border: 1px solid var(--color-border-2);
    border-radius: var(--border-radius-medium);
    padding: 12px 8px;
    overflow-y: auto;

    .panel-title {
      font-size: 14px;
      font-weight: 600;
      color: var(--color-text-1);
      padding: 0 8px 8px;
      border-bottom: 1px solid var(--color-border-2);
      margin-bottom: 8px;
    }

    :deep(.arco-tree-node-title) {
      font-size: 13px;
    }
  }

  .log-list-panel {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
}

.traceid {
  font-family: Consolas, Monaco, monospace;
  font-size: 12px;
  color: var(--color-text-3);
}

.log-content {
  margin: 0;
  padding: 4px 8px;
  font-family: Consolas, Monaco, 'Courier New', monospace;
  font-size: 12.5px;
  line-height: 1.55;
  white-space: pre-wrap;
  word-break: break-all;
  background: var(--color-fill-1);
  border-radius: 3px;
  color: var(--color-text-1);
  max-height: 260px;
  overflow-y: auto;
}
</style>
