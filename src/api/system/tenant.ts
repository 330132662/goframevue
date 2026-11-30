import { defHttp } from '@/utils/http';
import { FilterParam } from '/@/utils';

enum Api {
  getList = '/system/tenant/getList',
  save = '/system/tenant/save',
  upStatus = '/system/tenant/upStatus',
  del = '/system/tenant/del',
  getAdmins = '/system/tenant/getAdmins',
  bindAdmins = '/system/tenant/bindAdmins',
  getTenantAdmins = '/system/tenant/getTenantAdmins',
}

export function getList(params: any) {
  params = FilterParam(params);
  return defHttp.get({ url: Api.getList, params: params }, { errorMessageMode: 'message' });
}
export function save(params: object) {
  return defHttp.post({ url: Api.save, params: params }, { errorMessageMode: 'message' });
}
export function upStatus(params: object) {
  return defHttp.post({ url: Api.upStatus, params: params }, { errorMessageMode: 'message' });
}
export function del(params: object) {
  return defHttp.delete({ url: Api.del, params: params }, { errorMessageMode: 'message' });
}
export function getAdmins(params: any) {
  return defHttp.get({ url: Api.getAdmins, params }, { errorMessageMode: 'message' });
}
export function bindAdmins(params: object) {
  return defHttp.post({ url: Api.bindAdmins, params }, { errorMessageMode: 'message' });
}
export function getTenantAdmins(params: any) {
  return defHttp.get({ url: Api.getTenantAdmins, params }, { errorMessageMode: 'message' });
}
