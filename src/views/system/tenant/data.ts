import type { TableColumnData } from '@arco-design/web-vue/es/table/interface';

export const columns: TableColumnData[] = [
  {
    title: 'ID',
    dataIndex: 'id',
    width: 70,
    align: 'center',
  },
  {
    title: '租户编码',
    dataIndex: 'code',
    width: 150,
    tooltip: true,
  },
  {
    title: '租户名称',
    dataIndex: 'name',
    width: 180,
  },
  {
    title: '类型',
    dataIndex: 'is_platform',
    width: 90,
    align: 'center',
    render: ({ record }: any) => {
      return record.is_platform === 1 ? '平台租户' : '业务租户';
    },
  },
  {
    title: '管理员',
    dataIndex: 'admin_count',
    width: 90,
    align: 'center',
  },
  {
    title: '到期时间',
    dataIndex: 'expire_time',
    width: 160,
    render: ({ record }: any) => {
      return record.expire_time ? record.expire_time : '永久';
    },
  },
  {
    title: '状态',
    dataIndex: 'status',
    slotName: 'status',
    width: 90,
    align: 'center',
  },
  {
    title: '创建时间',
    dataIndex: 'createtime',
    slotName: 'createtime',
    width: 160,
    align: 'center',
  },
  {
    title: '备注',
    dataIndex: 'remark',
    width: 180,
    ellipsis: true,
  },
  {
    title: '操作',
    dataIndex: 'operations',
    slotName: 'operations',
    fixed: 'right',
    width: 220,
    align: 'center',
  },
];
