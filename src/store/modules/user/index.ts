import { defineStore } from 'pinia';
import router from '@/router';
import type { RouteRecordRaw} from 'vue-router';
import {
  login as userLogin,
  logout as userLogout,
  getUserInfo,
  // LoginData,
} from '@/api/user';
import { setToken,getToken, clearToken } from '@/utils/auth';
import { removeRouteListener } from '@/utils/route-listener';
import { resetLogoutPending } from '@/utils/http/authPending';
import { UserState} from './types';
import useAppStore from '../app';

const useUserStore = defineStore('user', {
  state: (): UserState => ({
    name: undefined,
    nickname: undefined,
    mobile: undefined,
    email: undefined,
    avatar: undefined,
    introduction: undefined,
    id: 0,
    business_id: 0,
    tenant_id: 0,      // 当前登录租户 id（平台为 0）
    is_platform: false,// 平台管理员 true，租户/商户管理员 false
    user_type: '',     // platform / tenant_admin / merchant_admin
    rooturls: {},//全部上传方式附件访问地址
    defrooturl: '',//设置的上传方式访问附件地址
    sessionTimeout: false,//登录是否已过期
    btnroles:[],//页面对应按钮权限
    createtime:"",
    pwd_reset_time:"",
  }),

  getters: {
    userInfo(state: UserState): UserState {
      return { ...state };
    },
  },

  actions: {
    setTokenData(info: string | undefined) {
      setToken(info);
    },
    // Set user's information
    setInfo(partial: Partial<UserState>) {
      this.$patch(partial);
    },
    // Reset user's information
    resetInfo() {
      this.$reset();
    },

    // Get user's information/获取用户信息
    async info() {
      const res = await getUserInfo();
      this.setInfo(res);
    },
    //设置token
    async setTokenArr(token:any) {
      setToken(token);
    },
    // 登录/Login
    async login(loginForm: any) {
      try {
        const res = await userLogin(loginForm);
        // 后端返回 res = { token, branding }；原来 res 就是 token 字符串，现在适配新格式
        const token = typeof res === 'string' ? res : (res?.token ?? res);
        setToken(token);
        // 贴牌 branding：覆盖 globalConfig 里的品牌相关字段，让当前租户显示自己的品牌
        if (res?.branding && typeof window !== 'undefined') {
          const bc = res.branding;
          const gc = window.globalConfig || {};
          if (bc.title)        gc.AppTitle_zhCN      = bc.title;
          if (bc.logo)         gc.Logo               = bc.logo;
          if (bc.favicon)      gc.Favicon            = bc.favicon;
          if (bc.company)      gc.Company           = bc.company;
          if (bc.companySite)  gc.CompanySite       = bc.companySite;
          if (bc.address)      gc.Address           = bc.address;
          if (bc.team)         gc.Team              = bc.team;
          if (bc.teamSite)     gc.TeamSite          = bc.teamSite;
          if (bc.icp)          gc.ICP               = bc.icp;
          if (bc.copyright)    gc.Copyright         = bc.copyright;
          if (bc.login_desc)   { try { gc.loginDesc_zhCN = JSON.parse(bc.login_desc); } catch { /* 兼容原值已是 JSON */ } }
          document.title = bc.title || document.title;
          window.globalConfig = gc;
        }
        resetLogoutPending(); // B3 登录成功复位 401 熔断标记，放行后续带 token 请求
        const appStore = useAppStore();
        appStore.setDynamicAddedRoute(false);//重注册路由
        return this.afterLoginAction();
      } catch (err) {
        clearToken();
        throw err;
      }
    },
    //登录成功后加载菜单
    async afterLoginAction(){
      if (!getToken()) return false;
      this.info() 
      const appStore = useAppStore();
      await appStore.fetchServerMenuConfig({});
      //注册路由
      if (!appStore.getIsDynamicAddedRoute) {
        appStore.appAsyncRoute.forEach( route => {
          if(route.name&&!router.hasRoute(route.name))
            router.addRoute(route as unknown as RouteRecordRaw);
        })
        appStore.setDynamicAddedRoute(true);
      }
      return true;
    },
    logoutCallBack() {
      const appStore = useAppStore();
      this.resetInfo();
      clearToken();
      removeRouteListener();
      appStore.clearServerMenu();
      // B5 登出/换账号时同步重置动态路由注册标记，防止守卫误判跳过 addRoute
      appStore.setDynamicAddedRoute(false);
    },
    setSessionTimeout(flag: boolean) {
      this.sessionTimeout = flag;
    },
    // 退出登录
    async logout(goLogin = false) {
      try {
        await userLogout();
      } finally {
        this.logoutCallBack();
      }
      setToken(undefined);
      goLogin && router.push('/login');
    },
    //清除登录信息
    clearloginfo() {
      clearToken();
      removeRouteListener();
      const currentRoute = router.currentRoute.value;
      router.push({
        name:"login",
        query: {
          ...router.currentRoute.value.query,
          redirect: currentRoute.name as string,
        },
      });
    },
  },
});

export default useUserStore;
