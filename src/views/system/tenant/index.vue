<template>
  <div class="container">
    <page-card breadcrumb scrollPage :isFullscreen="isFullscreen">
      <div class="table-toolbar flex flex-between">
        <div class="left">
          <a-space>
            <a-input :style="{ width: '200px' }" v-model="formModel.name" placeholder="搜索租户名称" allow-clear />
            <a-input :style="{ width: '180px' }" v-model="formModel.code" placeholder="搜索租户编码" allow-clear />
            <a-select v-model="formModel.status" :options="statusOptions" placeholder="状态" :style="{ width: '120px' }" allow-clear @change="fetchData" />
            <a-button type="primary" @click="fetchData">
              <template #icon><icon-search /></template>
              搜索
            </a-button>
            <a-button @click="reset">重置</a-button>
          </a-space>
        </div>
        <div class="right">
          <tabletool
            :showbtn="['create', 'refresh', 'selectdensity', 'fullscreen']"
            @create="openAddDrawer"
            @refresh="fetchData"
            @selectdensity="(data: any) => (size = data)"
            @fullscreen="(data: any) => (isFullscreen = data)"
          ></tabletool>
        </div>
      </div>
      <a-table
        row-key="id"
        :loading="loading"
        :pagination="false"
        :columns="(cloneColumns as TableColumnData[])"
        :data="renderData"
        :bordered="{ wrapper: true, cell: true }"
        :size="size"
        :scroll="{ x: '100%', y: isFullscreen ? boxheight - 70 + 'px' : '' }"
      >
        <template #createtime="{ record }">
          {{ dayjs(record.createtime).format('YYYY-MM-DD HH:mm') }}
        </template>
        <template #status="{ record }">
          <a-switch
            type="round"
            v-if="record.is_platform !== 1"
            v-model="record.status"
            :checked-value="0"
            :unchecked-value="1"
            @change="handleStatus(record)"
          >
            <template #checked>开</template>
            <template #unchecked>关</template>
          </a-switch>
          <cell-status v-else :status="record.status" />
        </template>
        <template #operations="{ record }">
          <a-button type="text" size="mini" @click="openBindModal(record)">绑定管理员</a-button>
          <a-divider direction="vertical" />
          <template v-if="record.is_platform !== 1">
            <Icon icon="svgfont-edit-square" class="iconbtn" @click="openEditDrawer(record)" :size="18" color="#0960bd" />
            <a-divider direction="vertical" />
            <a-popconfirm content="您确定要删除吗?" @ok="handleDel(record)">
              <Icon icon="svgfont-delete" class="iconbtn" :size="18" color="#ed6f6f" />
            </a-popconfirm>
          </template>
          <span v-else class="platform-tag">编辑/删除已保护</span>
        </template>
      </a-table>
    </page-card>

    <!-- 添加/编辑抽屉 -->
    <a-drawer
      v-model:visible="drawerVisible"
      :title="formModel.id ? '编辑租户' : '新增租户'"
      width="560px"
      :footer="false"
      unmount-on-close
    >
      <a-tabs v-model:active-key="drawerTab">
        <a-tab-pane key="base" title="基础信息">
          <a-form :model="formModel" layout="vertical" ref="formRef">
            <a-form-item label="租户编码" field="code" :rules="[{ required: true, message: '租户编码不能为空' }]">
              <a-input v-model="formModel.code" placeholder="如：acme" :disabled="!!formModel.id" />
            </a-form-item>
            <a-form-item label="租户名称" field="name" :rules="[{ required: true, message: '租户名称不能为空' }]">
              <a-input v-model="formModel.name" placeholder="如：Acme 科技有限公司" />
            </a-form-item>
            <a-form-item label="状态">
              <a-switch v-model="formModel.status" :checked-value="0" :unchecked-value="1" />
              <span class="ml-2 text-gray">正常/禁用</span>
            </a-form-item>
            <a-form-item label="到期时间">
              <a-date-picker v-model="formModel.expire_time" show-time format="YYYY-MM-DD HH:mm:ss" placeholder="不填=永久" style="width: 100%" />
            </a-form-item>
            <a-form-item label="备注">
              <a-textarea v-model="formModel.remark" :auto-size="{ minRows: 2, maxRows: 4 }" placeholder="可选" />
            </a-form-item>
          </a-form>
        </a-tab-pane>
        <a-tab-pane key="brand" title="品牌贴牌">
          <a-form :model="formModel" layout="vertical" ref="brandFormRef">
            <a-form-item label="系统标题">
              <a-input v-model="formModel.title" placeholder="如：Acme 管理后台" />
            </a-form-item>
            <a-form-item label="Logo 图片 URL">
              <a-input v-model="formModel.logo" placeholder="https://..." allow-clear />
            </a-form-item>
            <a-form-item label="Favicon 图标 URL">
              <a-input v-model="formModel.favicon" placeholder="https://..." allow-clear />
            </a-form-item>
            <a-form-item label="公司名称">
              <a-input v-model="formModel.company" allow-clear />
            </a-form-item>
            <a-form-item label="公司网站">
              <a-input v-model="formModel.company_site" placeholder="https://" allow-clear />
            </a-form-item>
            <a-form-item label="地址">
              <a-input v-model="formModel.address" allow-clear />
            </a-form-item>
            <a-form-item label="技术支持团队">
              <a-input v-model="formModel.team" allow-clear />
            </a-form-item>
            <a-form-item label="团队网站">
              <a-input v-model="formModel.team_site" placeholder="https://" allow-clear />
            </a-form-item>
            <a-form-item label="ICP 备案号">
              <a-input v-model="formModel.icp" allow-clear />
            </a-form-item>
            <a-form-item label="版权信息">
              <a-input v-model="formModel.copyright" placeholder="© 2024 XXX 版权所有" allow-clear />
            </a-form-item>
            <a-form-item label="登录页描述（JSON 数组）">
              <a-textarea
                v-model="formModel.login_desc"
                :auto-size="{ minRows: 2, maxRows: 5 }"
                placeholder='["欢迎使用","专业的企业级平台"]'
              />
              <div class="form-tip">JSON 数组格式，如包含中文请确保 UTF-8 编码</div>
            </a-form-item>
          </a-form>
        </a-tab-pane>
      </a-tabs>
      <div class="drawer-footer">
        <a-button @click="drawerVisible = false">取消</a-button>
        <a-button type="primary" :loading="saving" @click="handleSave">确定</a-button>
      </div>
    </a-drawer>

    <!-- 绑定管理员弹窗 -->
    <a-modal
      v-model:visible="bindVisible"
      :title="'绑定管理员 —— ' + (bindTarget?.name || '')"
      :footer="false"
      width="720px"
      unmount-on-close
    >
      <div class="bind-tip">
        <icon-info-circle class="tip-icon" />
        勾选右侧管理员后保存，已选中的管理员 <b>租户归属</b> 将变更为当前租户（原租户会失去这些管理员）
      </div>
      <a-transfer
        v-model="bindValues"
        :data="adminOptions"
        :show-search="true"
        :search-placeholder="['搜索用户名/姓名', '搜索已选']"
        :disabled="bindLoading"
        :titles="['可选管理员', '已绑定管理员']"
        :pagination="true"
        :page-size="10"
      />
      <div class="drawer-footer">
        <a-button @click="bindVisible = false">取消</a-button>
        <a-button type="primary" :loading="bindSaving" @click="handleBindSave">保存绑定</a-button>
      </div>
    </a-modal>
  </div>
</template>

<script lang="ts" setup>
import { ref, watch } from 'vue';
import useLoading from '@/hooks/loading';
import { getList, save, upStatus, del, getAdmins, bindAdmins } from '@/api/system/tenant';
import type { TableColumnData } from '@arco-design/web-vue/es/table/interface';
import cloneDeep from 'lodash/cloneDeep';
import { dayjs, shortcuts } from '@/utils/dayjs';
import { columns } from './data';
import { Icon } from '@/components/Icon';
import { Message } from '@arco-design/web-vue';
import { tabletool, SizeProps, statusOptions } from '/@/components/tabletool';

const { loading, setLoading } = useLoading(true);
const renderData = ref<any[]>([]);
const cloneColumns = ref<TableColumnData[]>([]);
const isFullscreen = ref(false);
const size = ref<SizeProps>('large');
const boxheight = ref(document.documentElement.clientHeight);
const drawerVisible = ref(false);
const drawerTab = ref('base');
const saving = ref(false);
const formRef = ref();
const brandFormRef = ref();

const defaultFormModel = () => ({
  id: 0,
  code: '',
  name: '',
  status: 0,
  expire_time: '',
  remark: '',
  // 品牌贴牌字段
  title: '',
  logo: '',
  favicon: '',
  login_desc: '',
  company: '',
  company_site: '',
  address: '',
  team: '',
  team_site: '',
  icp: '',
  copyright: '',
});
const formModel = ref(defaultFormModel());

// ========== 绑定管理员相关 ==========
const bindVisible = ref(false);
const bindLoading = ref(false);
const bindSaving = ref(false);
const bindTarget = ref<any>(null);
const adminOptions = ref<any[]>([]);
const bindValues = ref<number[]>([]);

const openBindModal = async (record: any) => {
  bindTarget.value = record;
  bindLoading.value = true;
  bindVisible.value = true;
  try {
    const res = await getAdmins({ tenant_id: record.id });
    const all: any[] = res.list || [];
    adminOptions.value = all.map((a) => ({
      value: a.id,
      label: `${a.username}（${a.name || a.nickname || '-'}）${a.tenant_name ? ' · ' + a.tenant_name : ''}`,
      disabled: false,
    }));
    // 已绑定的 admin_id 列表
    bindValues.value = all.filter((a) => a.is_bound).map((a) => a.id);
  } catch { /* 错误已拦截 */ }
  bindLoading.value = false;
};

const handleBindSave = async () => {
  if (!bindTarget.value) return;
  bindSaving.value = true;
  try {
    await bindAdmins({
      tenant_id: bindTarget.value.id,
      admin_ids: bindValues.value,
    });
    Message.success('绑定成功');
    bindVisible.value = false;
    fetchData();
  } catch { /* 错误已拦截 */ }
  bindSaving.value = false;
};

// ========== 原有逻辑 ==========
const fetchData = async () => {
  setLoading(true);
  try {
    const res = await getList({ ...formModel.value });
    renderData.value = res.list;
  } catch { /* 错误已拦截 */ }
  setLoading(false);
};

const reset = () => {
  formModel.value = { ...defaultFormModel(), code: formModel.value.code };
  formModel.value.code = '';
  formModel.value.name = '';
  formModel.value.status = '' as any;
  fetchData();
};

watch(
  () => columns,
  (val) => { cloneColumns.value = cloneDeep(val); },
  { deep: true, immediate: true }
);

fetchData();

const openAddDrawer = () => {
  formModel.value = defaultFormModel();
  drawerTab.value = 'base';
  drawerVisible.value = true;
};

const openEditDrawer = (record: any) => {
  formModel.value = {
    ...defaultFormModel(),
    id: record.id,
    code: record.code,
    name: record.name,
    status: record.status,
    expire_time: record.expire_time || '',
    remark: record.remark || '',
    // 品牌贴牌字段（列表接口如果返回了就带上）
    title: record.title || '',
    logo: record.logo || '',
    favicon: record.favicon || '',
    login_desc: record.login_desc || '',
    company: record.company || '',
    company_site: record.company_site || '',
    address: record.address || '',
    team: record.team || '',
    team_site: record.team_site || '',
    icp: record.icp || '',
    copyright: record.copyright || '',
  };
  drawerTab.value = 'base';
  drawerVisible.value = true;
};

const handleSave = async () => {
  try {
    await formRef.value.validate();
  } catch { return; }
  saving.value = true;
  try {
    await save({ ...formModel.value });
    Message.success(formModel.value.id ? '更新成功' : '创建成功');
    drawerVisible.value = false;
    fetchData();
  } catch { /* 错误已拦截 */ }
  saving.value = false;
};

const handleStatus = async (record: any) => {
  try {
    await upStatus({ id: record.id, status: record.status });
    Message.success('状态更新成功');
  } catch {
    record.status = record.status === 1 ? 0 : 1;
  }
};

const handleDel = async (record: any) => {
  try {
    await del({ ids: [record.id] });
    Message.success('删除成功');
    fetchData();
  } catch { /* 错误已拦截 */ }
};
</script>

<script lang="ts">
export default { name: 'tenant' };
</script>

<style scoped lang="less">
.iconbtn { user-select: none; cursor: pointer; opacity: .8; &:hover { opacity: 1; } }
.platform-tag { color: var(--color-text-3); font-size: 12px; }
.drawer-footer { display: flex; justify-content: flex-end; gap: 12px; margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--color-border-2); }
.bind-tip {
  display: flex; align-items: center; gap: 6px;
  padding: 10px 12px; margin-bottom: 16px;
  background: var(--color-fill-2); border-radius: 4px;
  font-size: 12px; color: var(--color-text-2);
  b { color: var(--color-text-1); }
}
.tip-icon { color: var(--color-blue-6); }
</style>
