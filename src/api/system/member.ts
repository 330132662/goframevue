import { defHttp } from '@/utils/http';
import { FilterParam } from '/@/utils';

enum Api {
  getList = '/system/member/getList',
  getScope = '/system/member/getScope',
}

// C端会员列表：平台/租户/商户三视角由后端按 token 隔离，前端只传筛选条件
export function getList(params: any) {
  return defHttp.get({ url: Api.getList, params: FilterParam(params) }, { errorMessageMode: 'message' });
}

// 筛选范围：返回当前视角可选的租户/商户，以及固定的归属 id
export function getScope() {
  return defHttp.get({ url: Api.getScope }, { errorMessageMode: 'message' });
}
