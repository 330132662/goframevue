// 所有值来自 .env / .env.development / .env.production，由 config/plugin/configEnv.ts 在 dev/build 时注入。
// 本地、测试线、生产线只改各自的 env 文件；本文件和打包命令都无需切换。
const domain = '%VITE_API_DOMAIN%'; // Go 服务接口域名；与前端同源部署时留空
const localhost = '%VITE_API_BASE_URL%'; // 本地/测试接口地址，如 http://192.168.1.141:8606
const list = (v) => (v ? v.split('|') : []); // env 中用 | 分隔数组，空值 => []

window.globalConfig = {
  Main_url: `${domain}`, // 域名
  Main_url_dev: `${localhost}`, // 本地域名
  Root_url: `${domain}/admin`, // 接口前缀
  Root_url_dev: `${localhost}/admin`, // 接口前缀-开发环境
  Upload_url: `${domain}/common`, // 上传接口前缀
  Upload_url_dev: `${localhost}/common`, // 上传接口前缀-开发环境

  AppTitle_zhCN: '%VITE_APP_TITLE_ZHCN%',
  AppTitle_zhTW: '%VITE_APP_TITLE_ZHTW%',
  AppTitle_enUS: '%VITE_APP_TITLE_ENUS%',
  CompanySite: '%VITE_COMPANY_SITE%',
  ICP: '%VITE_ICP%',
  Company: '%VITE_COMPANY%',
  Address: '%VITE_ADDRESS%',
  TeamSite: '%VITE_TEAM_SITE%',
  Team: '%VITE_TEAM%',
  loginTitle_zhCN: '%VITE_LOGIN_TITLE_ZHCN%',
  loginTitle_zhTW: '%VITE_LOGIN_TITLE_ZHTW%',
  loginTitle_enUS: '%VITE_LOGIN_TITLE_ENUS%',
  loginDesc_zhCN: list('%VITE_LOGIN_DESC_ZHCN%'),
  loginDesc_zhTW: list('%VITE_LOGIN_DESC_ZHTW%'),
  loginDesc_enUS: list('%VITE_LOGIN_DESC_ENUS%'),
  Copyright: '%VITE_COPYRIGHT%',
  RouterHome: '%VITE_ROUTER_HOME%',
  MaxSizeImage: Number('%VITE_MAX_SIZE_IMAGE%'), // 单位 M
  MaxSizeVideo: Number('%VITE_MAX_SIZE_VIDEO%'), // 单位 M
  DefaultAccountPassword: list('%VITE_DEFAULT_ACCOUNT_PASSWORD%'), // 正式项目留空 => []
};
