import { defHttp } from '@/utils/http';
import { FilterParam } from '/@/utils';
import md5 from 'md5';

enum Api {
  getList = '/system/merchant/getList',
  save = '/system/merchant/save',
  upStatus = '/system/merchant/upStatus',
  del = '/system/merchant/del',
  getRules = '/system/merchant/getRules',
  getAdmins = '/system/merchant/getAdmins',
  saveAdmin = '/system/merchant/saveAdmin',
  delAdmin = '/system/merchant/delAdmin',
}

export function getList(params: any) {
  params = FilterParam(params);
  return defHttp.get({ url: Api.getList, params: params }, { errorMessageMode: 'message' });
}
// 踩坑注释：密码在后端存 md5(入参+salt)，入参必须是 md5(明文)，
//           与全系统约定一致（少一层前端 md5 就会登录失败）
export function save(params: any) {
  if (params.admin_password) {
    params = Object.assign({}, params, { admin_password: md5(params.admin_password) });
  }
  return defHttp.post({ url: Api.save, params: params }, { errorMessageMode: 'message' });
}
export function upStatus(params: object) {
  return defHttp.post({ url: Api.upStatus, params: params }, { errorMessageMode: 'message' });
}
export function del(params: object) {
  return defHttp.delete({ url: Api.del, params: params }, { errorMessageMode: 'message' });
}
export function getRules(params: any) {
  return defHttp.get({ url: Api.getRules, params }, { errorMessageMode: 'message' });
}
export function getAdmins(params: any) {
  return defHttp.get({ url: Api.getAdmins, params }, { errorMessageMode: 'message' });
}
export function saveAdmin(params: any) {
  if (params.password) {
    params = Object.assign({}, params, { password: md5(params.password) });
  }
  return defHttp.post({ url: Api.saveAdmin, params: params }, { errorMessageMode: 'message' });
}
export function delAdmin(params: object) {
  return defHttp.delete({ url: Api.delAdmin, params: params }, { errorMessageMode: 'message' });
}
