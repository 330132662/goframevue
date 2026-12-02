<template>
  <div class="container">
    <page-card breadcrumb scrollPage :isFullscreen="isFullscreen">
      <div class="table-toolbar flex flex-between">
        <div class="left">
          <a-space>
            <a-input :style="{ width: '180px' }" v-model="formModel.name" placeholder="搜索商户名称" allow-clear />
            <a-input :style="{ width: '160px' }" v-model="formModel.merchant_no" placeholder="搜索商户编号" allow-clear />
            <a-select v-model="formModel.status" :options="statusOptions" placeholder="状态" :style="{ width: '110px' }" allow-clear @change="fetchData" />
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
          {{ record.createtime ? dayjs(record.createtime).format('YYYY-MM-DD HH:mm') : '-' }}
        </template>
        <template #status="{ record }">
          <a-switch
            type="round"
            v-model="record.status"
            :checked-value="0"
            :unchecked-value="1"
            @change="handleStatus(record)"
          >
            <template #checked>开</template>
            <template #unchecked>关</template>
          </a-switch>
        </template>
        <template #operations="{ record }">
          <a-button type="text" size="mini" @click="openAdminModal(record)">管理员</a-button>
          <a-divider direction="vertical" />
          <a-button type="text" size="mini" @click="openRulesModal(record)">菜单权限</a-button>
          <a-divider direction="vertical" />
          <Icon icon="svgfont-edit-square" class="iconbtn" @click="openEditDrawer(record)" :size="18" color="#0960bd" />
          <a-divider direction="vertical" />
          <a-popconfirm content="删除会级联清理商户角色、管理员和授权，确定删除吗？" @ok="handleDel(record)">
            <Icon icon="svgfont-delete" class="iconbtn" :size="18" color="#ed6f6f" />
          </a-popconfirm>
        </template>
      </a-table>
    </page-card>

    <!-- 添加/编辑抽屉 -->
    <a-drawer
      v-model:visible="drawerVisible"
      :title="formModel.id ? '编辑商户' : '新增商户'"
      width="560px"
      :footer="false"
      unmount-on-close
    >
      <a-form :model="formModel" layout="vertical" ref="formRef">
        <a-form-item label="归属租户" field="tenant_id" :rules="[{ required: true, message: '请选择归属租户' }]">
          <a-select v-model="formModel.tenant_id" placeholder="选择归属租户" allow-search allow-clear :disabled="!isPlatform">
            <a-option v-for="t in tenantOptions" :key="t.id" :value="t.id" :label="`${t.name}（${t.code}）`" />
          </a-select>
          <div class="form-tip" v-if="isPlatform">新建商户时必须选择归属租户；总平台开展业务也需通过租户下的商户来运营</div>
          <div class="form-tip" v-else>当前登录租户自动绑定，不可修改</div>
        </a-form-item>
        <a-form-item label="商户编号" field="merchant_no" :rules="[{ required: true, message: '商户编号不能为空' }]">
          <a-input v-model="formModel.merchant_no" placeholder="全局唯一，商户登录用，如：m001" :disabled="!!formModel.id" />
        </a-form-item>
        <a-form-item label="商户名称" field="name" :rules="[{ required: true, message: '商户名称不能为空' }]">
          <a-input v-model="formModel.name" placeholder="如：XX旗舰店" />
        </a-form-item>
        <a-form-item label="联系人">
          <a-input v-model="formModel.contact" allow-clear />
        </a-form-item>
        <a-form-item label="联系电话">
          <a-input v-model="formModel.phone" allow-clear />
        </a-form-item>
        <a-form-item label="邮箱">
          <a-input v-model="formModel.email" allow-clear />
        </a-form-item>
        <a-form-item label="地址">
          <a-input v-model="formModel.address" allow-clear />
        </a-form-item>
        <a-form-item label="营业执照号">
          <a-input v-model="formModel.business_license" allow-clear />
        </a-form-item>
        <a-form-item label="状态">
          <a-switch v-model="formModel.status" :checked-value="0" :unchecked-value="1" />
          <span class="ml-2 text-gray">正常/禁用</span>
        </a-form-item>
        <template v-if="!formModel.id">
          <a-divider orientation="text">初始管理员（自动绑定商户角色）</a-divider>
          <a-form-item label="管理员账号" field="admin_username" :rules="[{ required: true, message: '初始管理员账号不能为空' }]">
            <a-input v-model="formModel.admin_username" placeholder="商户登录账号" allow-clear />
          </a-form-item>
          <a-form-item label="管理员密码" field="admin_password" :rules="[{ required: true, message: '初始管理员密码不能为空' }]">
            <a-input-password v-model="formModel.admin_password" placeholder="商户登录密码" allow-clear />
          </a-form-item>
        </template>
        <a-form-item label="备注">
          <a-textarea v-model="formModel.remark" :auto-size="{ minRows: 2, maxRows: 4 }" placeholder="可选" />
        </a-form-item>
      </a-form>
      <div class="drawer-footer">
        <a-button @click="drawerVisible = false">取消</a-button>
        <a-button type="primary" :loading="saving" @click="handleSave">确定</a-button>
      </div>
    </a-drawer>

    <!-- 菜单权限弹窗 -->
    <a-modal
      v-model:visible="rulesVisible"
      :title="'菜单权限 —— ' + (rulesTarget?.name || '')"
      :footer="false"
      width="520px"
      unmount-on-close
    >
      <div class="bind-tip">
        <icon-info-circle class="tip-icon" />
        勾选商户可用的菜单和按钮；保存后同步到商户专属角色，所有商户管理员立即生效
      </div>
      <a-spin :loading="rulesLoading" style="display: block; max-height: 420px; overflow: auto">
        <a-tree
          v-model:checked-keys="rulesChecked"
          :data="rulesTreeData"
          :checkable="true"
          :default-expand-all="true"
          :check-strictly="false"
        />
      </a-spin>
      <div class="drawer-footer">
        <a-button @click="rulesVisible = false">取消</a-button>
        <a-button type="primary" :loading="rulesSaving" @click="handleRulesSave">保存</a-button>
      </div>
    </a-modal>

    <!-- 商户管理员弹窗 -->
    <a-modal
      v-model:visible="adminVisible"
      :title="'商户管理员 —— ' + (adminTarget?.name || '')"
      :footer="false"
      width="820px"
      unmount-on-close
    >
      <div class="table-toolbar flex flex-between" style="margin-bottom: 12px">
        <a-input :style="{ width: '200px' }" v-model="adminKeyword" placeholder="搜索账号/姓名" allow-clear @change="loadAdmins" />
        <a-button type="primary" size="small" @click="openAdminForm()">
          <template #icon><icon-plus /></template>
          新增管理员
        </a-button>
      </div>
      <a-table
        row-key="id"
        :loading="adminLoading"
        :pagination="false"
        :columns="adminColumns"
        :data="adminList"
        :bordered="{ wrapper: true, cell: true }"
        size="small"
      >
        <template #status="{ record }">
          <a-switch type="round" v-model="record.status" :checked-value="0" :unchecked-value="1" @change="handleAdminStatus(record)">
            <template #checked>开</template>
            <template #unchecked>关</template>
          </a-switch>
        </template>
        <template #operations="{ record }">
          <Icon icon="svgfont-edit-square" class="iconbtn" @click="openAdminForm(record)" :size="17" color="#0960bd" />
          <a-divider direction="vertical" />
          <a-popconfirm content="确定删除该管理员吗？" @ok="handleAdminDel(record)">
            <Icon icon="svgfont-delete" class="iconbtn" :size="17" color="#ed6f6f" />
          </a-popconfirm>
        </template>
      </a-table>
    </a-modal>

    <!-- 商户管理员表单弹窗 -->
    <a-modal
      v-model:visible="adminFormVisible"
      :title="adminForm.id ? '编辑商户管理员' : '新增商户管理员'"
      :footer="false"
      width="460px"
      unmount-on-close
    >
      <a-form :model="adminForm" layout="vertical" ref="adminFormRef">
        <a-form-item label="登录账号" field="username" :rules="[{ required: true, message: '登录账号不能为空' }]">
          <a-input v-model="adminForm.username" :disabled="!!adminForm.id" allow-clear />
        </a-form-item>
        <a-form-item :label="adminForm.id ? '密码（留空=不修改）' : '密码'" field="password" :rules="adminForm.id ? [] : [{ required: true, message: '密码不能为空' }]">
          <a-input-password v-model="adminForm.password" allow-clear />
        </a-form-item>
        <a-form-item label="姓名">
          <a-input v-model="adminForm.name" allow-clear />
        </a-form-item>
        <a-form-item label="昵称">
          <a-input v-model="adminForm.nickname" allow-clear />
        </a-form-item>
        <a-form-item label="手机号">
          <a-input v-model="adminForm.mobile" allow-clear />
        </a-form-item>
        <a-form-item label="邮箱">
          <a-input v-model="adminForm.email" allow-clear />
        </a-form-item>
        <a-form-item label="状态">
          <a-switch v-model="adminForm.status" :checked-value="0" :unchecked-value="1" />
          <span class="ml-2 text-gray">正常/禁用</span>
        </a-form-item>
        <a-form-item label="备注">
          <a-input v-model="adminForm.remark" allow-clear />
        </a-form-item>
      </a-form>
      <div class="drawer-footer">
        <a-button @click="adminFormVisible = false">取消</a-button>
        <a-button type="primary" :loading="adminFormSaving" @click="handleAdminFormSave">确定</a-button>
      </div>
    </a-modal>
  </div>
</template>

<script lang="ts" setup>
import { ref, watch, computed } from 'vue';
import useLoading from '@/hooks/loading';
import { useUserStore } from '@/store';
import {
  getList, save, upStatus, del, getRules,
  getAdmins, saveAdmin, delAdmin,
} from '@/api/system/merchant';
import { getList as getTenantList } from '@/api/system/tenant';
import type { TableColumnData } from '@arco-design/web-vue/es/table/interface';
import cloneDeep from 'lodash/cloneDeep';
import { dayjs } from '@/utils/dayjs';
import { columns } from './data';
import { Icon } from '@/components/Icon';
import { Message } from '@arco-design/web-vue';
import { tabletool, SizeProps, statusOptions } from '/@/components/tabletool';

const userStore = useUserStore();
// 踩坑注释：身份以 token 下发的 is_platform 为准，不能用当前路由或菜单推断。
// 租户登录时归属租户锁定为自己，下拉框只读；平台登录才允许选。
const isPlatform = computed(() => !!userStore.is_platform);

const { loading, setLoading } = useLoading(true);
const renderData = ref<any[]>([]);
const cloneColumns = ref<TableColumnData[]>([]);
const isFullscreen = ref(false);
const size = ref<SizeProps>('large');
const boxheight = ref(document.documentElement.clientHeight);
const drawerVisible = ref(false);
const saving = ref(false);
const formRef = ref();

const defaultFormModel = () => ({
  id: 0,
  tenant_id: '',
  merchant_no: '',
  name: '',
  contact: '',
  phone: '',
  email: '',
  address: '',
  business_license: '',
  status: 0,
  remark: '',
  admin_username: '',
  admin_password: '',
});
const formModel = ref(defaultFormModel());
const tenantOptions = ref<any[]>([]);

// ========== 商户列表 ==========
const fetchData = async () => {
  setLoading(true);
  try {
    const res = await getList({ ...formModel.value });
    renderData.value = res.list || [];
  } catch { /* 错误已拦截 */ }
  setLoading(false);
};

const loadTenants = async () => {
  if (!isPlatform.value) {
    // 租户端只展示自己，不拉全量租户列表（后端也会强制过滤，避免多余请求）
    const tid = Number(userStore.tenant_id) || 0;
    tenantOptions.value = tid ? [{ id: tid, name: '当前租户', code: '' }] : [];
    return;
  }
  try {
    const res = await getTenantList({});
    tenantOptions.value = res.list || [];
  } catch { /* 错误已拦截 */ }
};

const reset = () => {
  formModel.value = { ...defaultFormModel() };
  fetchData();
};

watch(
  () => columns,
  (val) => { cloneColumns.value = cloneDeep(val); },
  { deep: true, immediate: true }
);

// userStore.info() 在登录后异步填充，身份就绪后重新加载租户选项
watch(
  () => [userStore.is_platform, userStore.tenant_id],
  () => { loadTenants(); }
);

fetchData();
loadTenants();

const openAddDrawer = async () => {
  // 兜底：极端时序下打开抽屉时身份还没回来，先同步一次
  if (!isPlatform.value && !userStore.tenant_id) {
    try { await userStore.info(); } catch { /* 错误已拦截 */ }
  }
  formModel.value = defaultFormModel();
  if (!isPlatform.value) {
    // 租户登录：锁定为自己的 tenant_id，与 disabled 的下拉框显示一致
    formModel.value.tenant_id = Number(userStore.tenant_id) || 0;
  }
  drawerVisible.value = true;
};

const openEditDrawer = (record: any) => {
  formModel.value = {
    ...defaultFormModel(),
    id: record.id,
    tenant_id: record.tenant_id,
    merchant_no: record.merchant_no,
    name: record.name,
    contact: record.contact || '',
    phone: record.phone || '',
    email: record.email || '',
    address: record.address || '',
    business_license: record.business_license || '',
    status: record.status,
    remark: record.remark || '',
  };
  drawerVisible.value = true;
};

const handleSave = async () => {
  try { await formRef.value.validate(); } catch { return; }
  saving.value = true;
  try {
    await save({ ...formModel.value });
    Message.success(formModel.value.id ? '更新成功' : '创建成功（已自动建角色和初始管理员）');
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

// ========== 菜单权限 ==========
const rulesVisible = ref(false);
const rulesLoading = ref(false);
const rulesSaving = ref(false);
const rulesTarget = ref<any>(null);
const rulesChecked = ref<(string | number)[]>([]);
const rulesTreeData = ref<any[]>([]);

// 扁平列表 → a-tree 数据（按钮作为菜单子节点展示）
const buildTree = (list: any[], pid: number): any[] => {
  const nodes: any[] = [];
  for (const item of list) {
    if (Number(item.pid) === pid) {
      const isBtn = Number(item.type) === 2;
      const node: any = {
        key: Number(item.id),
        title: isBtn ? `[按钮] ${item.title}` : item.title,
      };
      const children = buildTree(list, Number(item.id));
      if (children.length) node.children = children;
      nodes.push(node);
    }
  }
  return nodes;
};

const openRulesModal = async (record: any) => {
  rulesTarget.value = record;
  rulesVisible.value = true;
  rulesLoading.value = true;
  try {
    const res = await getRules({ merchant_id: record.id });
    const flat: any[] = res.tree || [];
    rulesTreeData.value = buildTree(flat, 0);
    // 已勾选 = 商户角色 rules（只勾树里存在的叶子，父级由 a-tree 自动联动）
    rulesChecked.value = (res.rules || []).map((r: any) => Number(r));
  } catch { /* 错误已拦截 */ }
  rulesLoading.value = false;
};

const handleRulesSave = async () => {
  if (!rulesTarget.value) return;
  rulesSaving.value = true;
  try {
    const t = rulesTarget.value;
    // 踩坑注释：编辑走 save 全量更新，必须带上商户基础字段，否则会把基础信息刷空
    await save({
      id: t.id,
      tenant_id: t.tenant_id,
      merchant_no: t.merchant_no,
      name: t.name,
      contact: t.contact,
      phone: t.phone,
      email: t.email,
      address: t.address,
      business_license: t.business_license,
      status: t.status,
      remark: t.remark,
      rules: rulesChecked.value,
    });
    Message.success('菜单权限已保存，商户管理员下次登录生效');
    rulesVisible.value = false;
    fetchData();
  } catch { /* 错误已拦截 */ }
  rulesSaving.value = false;
};

// ========== 商户管理员 ==========
const adminVisible = ref(false);
const adminLoading = ref(false);
const adminTarget = ref<any>(null);
const adminList = ref<any[]>([]);
const adminKeyword = ref('');
const adminFormVisible = ref(false);
const adminFormSaving = ref(false);
const adminFormRef = ref();

const adminColumns: TableColumnData[] = [
  { title: 'ID', dataIndex: 'id', width: 60, align: 'center' },
  { title: '登录账号', dataIndex: 'username', width: 120 },
  { title: '姓名', dataIndex: 'name', width: 100 },
  { title: '手机号', dataIndex: 'mobile', width: 120 },
  { title: '邮箱', dataIndex: 'email', width: 140 },
  { title: '状态', dataIndex: 'status', slotName: 'status', width: 80, align: 'center' },
  { title: '操作', dataIndex: 'operations', slotName: 'operations', width: 100, align: 'center' },
];

const defaultAdminForm = () => ({
  id: 0,
  merchant_id: 0,
  username: '',
  password: '',
  name: '',
  nickname: '',
  mobile: '',
  email: '',
  status: 0,
  remark: '',
});
const adminForm = ref(defaultAdminForm());

const openAdminModal = (record: any) => {
  adminTarget.value = record;
  adminKeyword.value = '';
  adminVisible.value = true;
  loadAdmins();
};

const loadAdmins = async () => {
  if (!adminTarget.value) return;
  adminLoading.value = true;
  try {
    const res = await getAdmins({
      merchant_id: adminTarget.value.id,
      keyword: adminKeyword.value,
    });
    adminList.value = res.list || [];
  } catch { /* 错误已拦截 */ }
  adminLoading.value = false;
};

const openAdminForm = (record?: any) => {
  adminForm.value = {
    ...defaultAdminForm(),
    merchant_id: adminTarget.value?.id || 0,
    ...(record ? {
      id: record.id,
      username: record.username,
      name: record.name || '',
      nickname: record.nickname || '',
      mobile: record.mobile || '',
      email: record.email || '',
      status: record.status,
      remark: record.remark || '',
    } : {}),
  };
  adminFormVisible.value = true;
};

const handleAdminFormSave = async () => {
  try { await adminFormRef.value.validate(); } catch { return; }
  adminFormSaving.value = true;
  try {
    await saveAdmin({ ...adminForm.value });
    Message.success(adminForm.value.id ? '更新成功' : '添加成功（已自动绑定商户角色）');
    adminFormVisible.value = false;
    loadAdmins();
  } catch { /* 错误已拦截 */ }
  adminFormSaving.value = false;
};

const handleAdminStatus = async (record: any) => {
  try {
    await saveAdmin({
      id: record.id,
      merchant_id: record.merchant_id,
      username: record.username,
      name: record.name,
      nickname: record.nickname,
      mobile: record.mobile,
      email: record.email,
      status: record.status,
      remark: record.remark,
    });
    Message.success('状态更新成功');
  } catch {
    record.status = record.status === 1 ? 0 : 1;
  }
};

const handleAdminDel = async (record: any) => {
  try {
    await delAdmin({ ids: [record.id], merchant_id: record.merchant_id });
    Message.success('删除成功');
    loadAdmins();
  } catch { /* 错误已拦截 */ }
};
</script>

<script lang="ts">
export default { name: 'mercha' };
</script>

<style scoped lang="less">
.iconbtn { user-select: none; cursor: pointer; opacity: .8; &:hover { opacity: 1; } }
.drawer-footer { display: flex; justify-content: flex-end; gap: 12px; margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--color-border-2); }
.form-tip { font-size: 12px; color: var(--color-text-3); margin-top: 4px; }
.bind-tip {
  display: flex; align-items: center; gap: 6px;
  padding: 10px 12px; margin-bottom: 16px;
  background: var(--color-fill-2); border-radius: 4px;
  font-size: 12px; color: var(--color-text-2);
}
.tip-icon { color: var(--color-blue-6); }
</style>
