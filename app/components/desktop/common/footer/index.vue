<template>
  <div class="bomaos-footer">
    <div v-if="storeServices.length" class="start-box">
      <div class="container">
        <div class="auto-width join-apy-wrap sm-p-lr-15">
          <ul class="service-list">
            <li
                v-for="(item, index) in storeServices"
                :key="index"
                :class="{ 'box-sizing-show': index !== (storeServices.length - 1) }"
            >
              <img
                  v-if="isSafeImageUrl(item.icon)"
                  class="service-icon-img"
                  :src="item.icon"
                  :alt="item.name || ''"
              />
              <div
                  v-else-if="!isReseller && item.icon"
                  v-html="item.icon"
              ></div>
              <svg v-else class="service-icon-default" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2 4 6v6c0 5 3.4 9.7 8 10 4.6-.3 8-5 8-10V6l-8-4Z"/>
              </svg>
              <div>
                <h3 class="font-weight-bold font-size-24">{{ item.name }}</h3>
                <p class="color-main-596680">{{ item.summary }}</p>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </div>
    <div class="bomaos-tools-widget">
      <div class="container" style="display: flex">
        <n-row gutter="15">
          <n-col :span="6">
            <nav style="margin-right: 15px">
              <div class="title">平台简介</div>
              <div class="turn" style="color: var(--bomaos-gray-6); line-height: 1.5;">
                {{ setting?.introduction }}
              </div>
            </nav>
          </n-col>
          <n-col :span="3">
            <nav>
              <div class="title">功能导航</div>
              <div class="turn" style="color: var(--bomaos-gray-6)">
                <nuxt-link to="/user/orders">我的订单</nuxt-link>
                <nuxt-link v-if="features.inviteRebate" to="/user/spread">邀请好友</nuxt-link>
                <nuxt-link v-if="features.reseller" to="/user/reseller">分销中心</nuxt-link>
                <nuxt-link v-if="features.apiIntegration" to="/user/api">API 对接</nuxt-link>
                <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer">网站地图</a>
                <template v-for="(link, index) in resellerSiteStore.footerLinks" :key="'res-footer-' + index">
                  <a v-if="/^https?:\/\//i.test(link.url)" :href="link.url" target="_blank" rel="noopener noreferrer">{{ link.label }}</a>
                  <nuxt-link v-else :to="link.url">{{ link.label }}</nuxt-link>
                </template>
              </div>
            </nav>
          </n-col>
          <n-col :span="3">
            <nav>
              <div class="title">条款政策</div>
              <div class="turn" style="color: var(--bomaos-gray-6)">
                <nuxt-link to="/agreement/privacy">隐私政策</nuxt-link>
                <nuxt-link to="/agreement/user">用户协议</nuxt-link>
              </div>
            </nav>
          </n-col>
          <n-col :span="6">
            <nav>
              <div class="title">客服在线时间</div>
              <div class="turn" style="color: var(--bomaos-gray-6)">
                <div>{{ workTime.operatingHours }}</div>
                <div>{{ workTime.weekends }}</div>
                <div>{{ workTime.description }}</div>
              </div>
            </nav>
          </n-col>
          <n-col :span="6">
            <nav>
              <div class="title">联系我们</div>
              <div class="turn" style="color: var(--bomaos-gray-6)">
                <div v-for="(item, index) in customerServices" :key="index" style="display: flex; align-items: center;">
                  <span style="width: 80px">{{ item.label }}</span>
                  <a
                      v-if="isSafeHref(item.url)"
                      :href="item.url"
                      target="_blank"
                      rel="noopener noreferrer"
                      style="margin-top: 0"
                  >{{ item.name }}</a>
                  <span v-else>{{ item.name }}</span>
                </div>
              </div>
            </nav>
          </n-col>
        </n-row>
      </div>
    </div>
    <div style="border-top: 1px solid var(--bomaos-active-color);">
      <div class="container">
        <div class="link-box">
          <div class="container beian">
            <n-space style="align-items: center;" :size="10">
              <span>Copyright © 2025 {{ setting?.websiteName }}</span>
              <n-divider
                  v-if="(icpNumber || policeNumber) && setting?.websiteName"
                  vertical
                  style="background-color: rgba(255, 255, 255, 0.25);"
              />
              <a
                  v-if="icpNumber"
                  class="beian-url"
                  :href="icpLink"
                  target="_blank"
                  rel="noopener noreferrer"
              >{{ icpNumber }}</a>
              <n-divider
                  v-if="icpNumber && policeNumber"
                  vertical
                  style="background-color: rgba(255, 255, 255, 0.25);"
              />
              <a
                  v-if="policeNumber"
                  class="beian-url police-filing"
                  :href="policeLink"
                  target="_blank"
                  rel="noopener noreferrer"
              >
                <svg class="police-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 2 4 5.5v5.7c0 4.7 3.3 8.7 8 10.3 4.7-1.6 8-5.6 8-10.3V5.5L12 2Zm0 2.2 6 2.6v4.4c0 3.8-2.6 7-6 8.4-3.4-1.4-6-4.6-6-8.4V6.8l6-2.6Z"/>
                  <path d="m12 7 1.2 2.5 2.8.4-2 2 .5 2.8L12 13.4l-2.5 1.3.5-2.8-2-2 2.8-.4L12 7Z"/>
                </svg>
                {{ policeNumber }}
              </a>
            </n-space>
            <n-space justify="center" style="align-items: center;" :size="8">
              <svg class="icon" viewBox="0 0 4761 1024" xmlns="http://www.w3.org/2000/svg" width="90" height="25">
                <path d="M573.44 649.216a37.2736 37.2736 0 0 1-49.5616-15.1552l-2.4576-5.3248-102.4-225.28a27.4432 27.4432 0 0 1 0-8.192 18.432 18.432 0 0 1 18.432-18.432h0.4096a17.16224 17.16224 0 0 1 11.0592 3.6864l122.88 86.016c9.09312 6.10304 19.78368 9.37984 30.72 9.4208 6.59456 0.04096 13.14816-1.2288 19.2512-3.6864L1187.84 218.7264A604.5696 604.5696 0 0 0 727.4496 20.0704C416.1536 20.0704 163.84 230.1952 163.84 491.52a441.1392 441.1392 0 0 0 194.9696 354.7136 37.2736 37.2736 0 0 1 13.5168 40.96L346.9312 983.04a52.34688 52.34688 0 0 0-2.8672 13.5168 18.432 18.432 0 0 0 18.0224 18.8416h0.8192a23.3472 23.3472 0 0 0 10.6496-3.2768l122.88-71.2704c9.0112-5.5296 19.33312-8.51968 29.9008-8.6016 5.57056 0 11.0592 0.8192 16.384 2.4576 59.84256 16.91648 121.73312 25.47712 183.9104 25.3952 311.296 0 564.0192-210.1248 564.0192-469.4016A407.1424 407.1424 0 0 0 1228.8 271.9744l-650.8544 374.784-4.5056 2.4576z" fill="#1AAD19" p-id="6172"></path>
                <path d="M2648.4736 353.8944h422.7072v38.0928H2648.4736zM2648.4736 472.2688h422.7072v40.96H2648.4736zM3060.5312 822.8864V593.92h-401.408v228.9664h401.408z m-360.448-191.2832h319.8976v153.1904h-319.8976v-153.1904zM2532.5568 846.6432V319.8976a1300.72576 1300.72576 0 0 0 62.2592-163.84l-37.6832-21.7088a1205.20704 1205.20704 0 0 1-160.5632 351.0272l22.528 40.96c23.7568-35.2256 48.7424-76.5952 72.4992-120.0128v442.368l40.96-2.048zM4068.9664 846.6432V319.8976a1367.61344 1367.61344 0 0 0 62.6688-163.84l-38.0928-21.7088A1194.88512 1194.88512 0 0 1 3932.16 485.376l22.528 40.96c23.7568-35.2256 48.7424-76.5952 72.4992-120.0128v442.368l41.7792-2.048zM3115.8272 232.6528H2867.2l26.624-15.1552c-2.8672-6.9632-11.0592-23.7568-19.2512-40.96s-15.9744-33.1776-19.6608-40.96l-37.6832 21.7088c13.5168 25.3952 24.9856 48.7424 35.2256 71.2704a29.9008 29.9008 0 0 1 2.8672 7.3728h-248.2176v40.96h508.7232V232.6528zM2024.6528 201.5232h-38.0928v133.12h-71.68V144.9984h-37.6832v189.6448h-74.5472V201.5232h-38.0928V372.736h260.096zM1776.4352 447.2832H2007.04v38.0928h-230.6048zM1825.9968 632.0128v-34.4064h116.3264v84.7872c1.67936 18.47296-2.94912 36.94592-13.1072 52.4288l23.3472 40.96c20.48-16.384 55.296-46.2848 103.6288-88.4736l-17.2032-31.9488-58.5728 49.9712v-145.408h-194.9696v57.344c5.3248 79.0528-14.336 135.168-58.5728 167.5264l20.8896 36.4544a218.7264 218.7264 0 0 0 78.2336-189.2352zM1577.3696 324.4032l22.9376 40.96a778.93632 778.93632 0 0 0 146.2272-204.8l-35.2256-20.48a656.26112 656.26112 0 0 1-133.9392 184.32zM1566.72 562.7904l21.2992 36.4544c22.528-26.2144 44.6464-53.6576 65.536-81.92v327.68h37.6832V454.656c18.39104-32.768 34.93888-66.56 49.5616-101.1712l-36.864-20.8896a799.82592 799.82592 0 0 1-138.0352 229.376l0.8192 0.8192z" fill="#ffffff" p-id="6173"></path>
                <path d="M2302.7712 313.344v-37.6832h-168.3456c16.54784-45.17888 28.75392-91.79136 36.4544-139.264h-40.96a948.14208 948.14208 0 0 1-110.592 294.5024l23.7568 40.96 17.6128-35.2256c6.5536-11.4688 11.8784-21.2992 15.9744-29.0816a790.40512 790.40512 0 0 0 61.44 245.76 622.592 622.592 0 0 1-126.976 148.6848l21.7088 37.6832a620.70784 620.70784 0 0 0 122.88-146.2272 755.13856 755.13856 0 0 0 116.736 148.2752l22.1184-38.912a610.59072 610.59072 0 0 1-113.0496-147.456 857.12896 857.12896 0 0 0 81.92-342.4256l39.3216 0.4096z m-140.0832 294.912a1045.9136 1045.9136 0 0 1-55.296-260.5056 244.9408 244.9408 0 0 1 14.336-34.4064h101.5808a871.8336 871.8336 0 0 1-60.6208 294.912zM3884.6464 273.2032v-40.96H3563.52V130.2528h-40.96v102.4h-322.7648v40.96h320.3072V409.6h-207.6672v36.864a725.11488 725.11488 0 0 0 96.256 149.9136c28.672 35.18464 60.78464 67.42016 95.8464 96.256a839.02464 839.02464 0 0 1-290.4064 111.8208l24.1664 40.96a1002.37312 1002.37312 0 0 0 299.008-128.2048 785.98144 785.98144 0 0 0 284.2624 127.3856l16.7936-31.5392s-44.6464-11.8784-111.8208-37.6832a793.10848 793.10848 0 0 1-161.3824-81.92 603.01312 603.01312 0 0 0 204.8-263.3728l-34.4064-20.48H3563.52V273.2032h321.1264z m-163.84 170.3936a513.26976 513.26976 0 0 1-184.32 220.7744 629.26848 629.26848 0 0 1-183.0912-220.7744h367.4112zM4403.6096 793.8048h-23.3472v40.96h35.6352a100.7616 100.7616 0 0 0 79.0528-25.8048c18.10432-20.84864 26.70592-48.3328 23.7568-75.776V353.4848H4628.48v-40.96h-109.7728V137.216h-40.96v175.3088h-337.5104v40.96h337.5104v379.6992c0 41.3696-25.8048 60.6208-74.1376 60.6208z" fill="#ffffff" p-id="6174"></path>
                <path d="M4312.2688 658.6368l40.96-23.7568c-21.7088-44.2368-50.7904-102.8096-86.8352-174.8992l-36.864 21.7088a3287.73632 3287.73632 0 0 1 82.7392 176.9472z" fill="#ffffff"></path>
              </svg>
              <n-divider vertical style="background-color: var(--bomaos-background-3);" />
              <svg class="icon" viewBox="0 0 2156 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" width="50" height="25"><path d="M1864.704 287.232c10.752 0 16.384 5.632 16.384 14.336L1873.92 360.96h-355.84V297.984l116.736-3.584v2.048l115.2-3.584v-2.048l114.688-3.584z m115.2 7.168c-2.048-30.72-19.968-46.592-52.224-46.592l-177.664 7.168V201.216h-60.928c-37.888 0-53.76 7.168-53.76 19.968v37.888l-116.736 5.632v-21.504c-71.68-5.632-105.984 2.048-105.984 19.968v138.24h222.72v96.768h-152.576v35.84h152.576V716.8l115.2-10.752v-172.544H1914.88v-37.888l-165.376 2.048v-97.28h192v-17.92h3.584c10.752-2.048 17.92-9.216 25.088-25.088l9.728-62.976z m-614.4 34.304h-60.928V201.216h-60.928c-35.84-2.048-53.76 5.632-52.224 17.92v109.568h-215.552v37.888h214.016v366.592h113.152V366.592h62.976v-37.888z" fill="#0291fe" p-id="48675"></path><path d="M955.904 201.216c-35.84-2.048-50.688 5.632-52.224 17.92-6.656 53.248-52.224 116.736-154.624 186.88l16.384 23.552 77.312-35.84 2.048 312.832 113.152 14.336V320c32.256-37.888 48.64-77.312 50.176-118.784h-52.224z" fill="#0291fe" p-id="48676"></path><path d="M1814.528 623.616l62.976 62.976c7.168 7.168 14.336 7.168 19.968 0l62.976-62.976c5.632-5.632 5.632-12.8 0-17.92L1896.96 542.72c-5.632-7.168-12.8-7.168-19.968 0l-30.72 30.72-32.256 32.256c-6.656 6.656-6.656 12.288 0.512 17.92M1175.04 484.864l-82.432-84.48c-7.168-7.168-17.92-7.168-25.088 0L983.04 484.864c-9.216 9.216-9.216 16.384 0 25.088l84.48 82.432c7.168 7.168 17.92 7.168 25.088 0l82.432-82.432c8.704-8.704 8.704-15.872 0-25.088" fill="#0291fe" p-id="48677"></path><path d="M1992.192 827.904s163.84-155.136 163.328-163.328c0-5.632-5.632-9.216-12.8-7.168l-27.136 3.584c-183.296 37.888-411.648 62.976-688.128 75.264-312.832 12.8-544.256-2.048-698.88-45.056-48.64-14.336-93.184-27.136-136.704-39.424-34.304-12.8-66.56-21.504-96.768-32.256-16.384-5.632-32.256-10.752-46.592-16.384-102.4-45.056-184.832-66.56-244.224-64.512-55.808 0-102.4 12.8-140.288 37.888-39.424 27.136-57.856 62.464-57.344 108.032 1.024 50.176 18.944 90.624 59.904 117.76 28.672 19.968 65.536 31.744 107.008 36.864 0 0-55.296-12.8-78.848-30.72-34.304-23.552-52.224-53.76-52.224-93.184 0-77.312 54.784-208.384 403.968-43.008 21.504 10.752 45.056 23.552 71.68 35.84 2.048 2.048 7.168 3.584 10.752 5.632 71.68 35.84 140.288 62.976 208.384 84.48 249.856 75.264 619.008 113.152 1209.344 40.448" fill="#0291fe" p-id="48678"></path><path d="M400.384 227.84v68.096H174.08v35.84h224.768v86.016l-159.744 2.048v37.888L578.56 455.68c-16.384 59.392-43.008 115.2-86.016 166.912 30.72 10.752 60.928 21.504 95.232 32.256 60.928-73.728 98.816-151.04 108.032-237.056H512V333.824h233.472v-35.84H512V211.968L452.608 209.92c-35.84-2.048-52.224 5.632-52.224 17.92M204.8 842.24s185.856 7.68 301.568-108.032c7.168-7.168 16.384-14.336 23.552-21.504-3.584-2.048-62.976-30.72-82.432-41.472l-7.168 7.168c-35.84 34.304-77.312 60.928-120.32 82.432-41.472 19.968-77.312 28.672-105.984 30.72-95.232 0-143.872-35.84-143.872-105.984 0-48.64 36.352-77.824 104.448-94.208-83.456 1.024-131.072 45.568-131.072 122.88 0 39.424 17.92 70.144 52.224 93.184 22.528 16.896 74.752 33.28 109.056 34.816" fill="#0291fe" p-id="48679"></path></svg>
              <n-divider vertical style="background-color: var(--bomaos-background-3);" />
              <svg class="icon" viewBox="0 0 2828 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" width="50" height="25"><path d="M531.504762 0H2291.809524c282.819048 0 512 229.180952 512 512S2574.628571 1024 2291.809524 1024H531.504762C248.685714 1024 19.504762 794.819048 19.504762 512S248.685714 0 531.504762 0z" fill="#FFFFFF" p-id="15346"></path><path d="M594.895238 799.695238c39.009524 0 73.142857-4.87619 102.4-9.752381s58.514286-19.504762 82.895238-34.133333c24.380952-14.628571 43.885714-34.133333 63.390476-58.514286s29.257143-53.638095 39.009524-87.771428L975.238095 253.561905h-156.038095l-92.647619 346.209524c0 4.87619-4.87619 14.628571-9.752381 24.380952s-9.752381 14.628571-19.504762 24.380952c-9.752381 4.87619-19.504762 14.628571-34.133333 19.504762-14.628571 4.87619-29.257143 4.87619-48.761905 4.876191s-34.133333 0-43.885714-4.876191-19.504762-9.752381-24.380953-14.628571c-4.87619-4.87619-4.87619-14.628571-4.87619-24.380953s0-14.628571 4.87619-24.380952c34.133333-136.533333 63.390476-238.933333 78.019048-307.2 0-9.752381 4.87619-24.380952 9.752381-43.885714H477.866667l-92.647619 355.961905c4.87619 39.009524 4.87619 68.266667 4.87619 92.647619 4.87619 24.380952 14.628571 43.885714 34.133333 58.514285s39.009524 24.380952 68.266667 29.257143c29.257143 9.752381 63.390476 9.752381 102.4 9.752381z m487.619048 0c43.885714 0 78.019048-4.87619 107.27619-9.752381 29.257143-9.752381 53.638095-19.504762 78.019048-34.133333s39.009524-34.133333 48.761905-53.638095 24.380952-43.885714 29.257142-73.142858c4.87619-24.380952 9.752381-43.885714 9.752381-63.390476s0-34.133333-9.752381-48.761905-19.504762-24.380952-34.133333-34.133333-43.885714-19.504762-73.142857-29.257143c-14.628571-4.87619-29.257143-9.752381-39.009524-9.752381-4.87619-4.87619-9.752381-4.87619-14.628571-9.752381-4.87619-4.87619-9.752381-4.87619-9.752381-9.752381v-14.628571c4.87619-14.628571 9.752381-24.380952 24.380952-29.257143 14.628571-4.87619 29.257143-9.752381 53.638095-9.752381h34.133334c14.628571 0 24.380952 4.87619 39.009524 4.876191s24.380952 4.87619 34.133333 4.87619c9.752381 0 19.504762 4.87619 24.380952 4.876191l29.257143-121.904762c-14.628571-4.87619-29.257143-9.752381-53.638095-14.628572-19.504762 0-43.885714-4.87619-78.019048-4.87619-34.133333 0-63.390476 4.87619-87.771428 9.752381s-53.638095 14.628571-73.142857 29.257143c-19.504762 14.628571-39.009524 29.257143-53.638096 53.638095-14.628571 19.504762-29.257143 48.761905-34.133333 78.019047-4.87619 24.380952-9.752381 43.885714-9.752381 63.390477 0 14.628571 4.87619 29.257143 9.752381 43.885714s19.504762 24.380952 34.133333 29.257143 39.009524 14.628571 68.266667 24.380952c14.628571 4.87619 29.257143 9.752381 39.009524 9.752381s14.628571 9.752381 19.504762 9.752381 4.87619 9.752381 9.752381 14.628572v14.628571c0 9.752381-4.87619 14.628571-9.752381 19.504762l-14.628572 14.628571c-4.87619 4.87619-14.628571 4.87619-24.380952 9.752381h-78.019048c-14.628571 0-24.380952-4.87619-39.009524-4.87619-14.628571 0-24.380952-4.87619-34.133333-4.876191-9.752381-4.87619-19.504762-4.87619-29.257143-9.752381l-34.133333 131.657143c19.504762 4.87619 39.009524 9.752381 68.266667 14.628572 14.628571 4.87619 43.885714 4.87619 73.142857 4.87619z m521.752381-4.87619c39.009524 0 78.019048-4.87619 112.152381-14.628572 34.133333-9.752381 68.266667-24.380952 97.523809-43.885714s53.638095-48.761905 73.142857-82.895238c19.504762-34.133333 39.009524-78.019048 53.638096-131.657143 14.628571-53.638095 19.504762-102.4 14.628571-136.533333s-14.628571-63.390476-34.133333-82.895238c-19.504762-19.504762-43.885714-34.133333-73.142858-39.009524s-68.266667-9.752381-107.27619-9.752381h-204.8l-141.409524 541.257143h209.676191z m-19.504762-131.657143L1657.904762 380.342857h43.885714c19.504762 0 39.009524 0 53.638095 4.876191 14.628571 4.87619 24.380952 9.752381 29.257143 19.504762s9.752381 24.380952 9.752381 43.885714-4.87619 43.885714-14.628571 68.266666c-4.87619 29.257143-14.628571 48.761905-24.380953 68.266667s-19.504762 34.133333-29.257142 43.885714c-9.752381 9.752381-24.380952 19.504762-39.009524 24.380953-14.628571 4.87619-34.133333 4.87619-58.514286 4.87619h-43.885714z m624.152381 131.657143L2311.314286 390.095238H2438.095238l34.133333-136.533333h-409.6L2028.495238 390.095238h126.780952L2048 794.819048h160.914286z" fill="#16CBAF" p-id="15347"></path></svg>
            </n-space>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type {StoreSetting} from "~/api/settings/store-setting/model";
import {useSettingStore} from "~/store/useSettingStore";
import {useResellerSiteStore} from "~/store/useResellerSiteStore";
import {useFeatureSettings} from "~/composables/useFeatureSettings";

const settingStore = useSettingStore();
const setting = computed(() => settingStore.setting as StoreSetting | null);
const resellerSiteStore = useResellerSiteStore();
const isReseller = computed(() => resellerSiteStore.isReseller);
const { features } = useFeatureSettings();

const storeServices = computed(() =>
  parseJsonArray<{ name?: string; summary?: string; icon?: string }>(
    setting.value?.storeServiceConfig as string
  )
);
const workTime = computed(() =>
  parseJsonObject<{ operatingHours?: string; weekends?: string; description?: string }>(
    setting.value?.workTimeConfig as string
  )
);
const customerServices = computed(() =>
  parseJsonArray<{ label?: string; name?: string; url?: string }>(
    setting.value?.customerServiceConfig as string
  )
);

const isSafeImageUrl = (url?: string) => {
  const value = String(url ?? '').trim();
  return /^https?:\/\//i.test(value) || value.startsWith('/');
};

const isSafeHref = (url?: string) => {
  const value = String(url ?? '').trim();
  return /^(https?:|mailto:|tel:)/i.test(value);
};

const isSafeLink = (url?: string) => {
  const value = String(url ?? '').trim();
  return /^https?:\/\//i.test(value);
};

const icpNumber = computed(() =>
  String(setting.value?.icpNumber ?? '').trim()
);
const policeNumber = computed(() =>
  String(setting.value?.policeNumber ?? '').trim()
);
const icpLink = computed(() => {
  const url = String(setting.value?.icpLink ?? '').trim();
  return isSafeLink(url) ? url : 'https://beian.miit.gov.cn/';
});
const policeLink = computed(() => {
  const url = String(setting.value?.policeLink ?? '').trim();
  return isSafeLink(url) ? url : 'https://beian.mps.gov.cn/';
});
</script>

<style scoped lang="less">
.bomaos-footer {
  border-top: var(--bomaos-border-color);
  background-color: var(--bomaos-background-2);
}

.link-box {
  height: auto;
  .beian {
    text-align: center;
    padding-top: 15px;
    padding-bottom: 15px;
    font-size: .8rem;
    font-weight: 400;
    font-family: Content-font, Roboto, sans-serif;
    color: var(--bomaos-white);
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
}

.start-box {
  width: 100%;
  padding: 30px 0;
  background: var(--bomaos-background-color) url(/assets/images/bg-footer.jpg) no-repeat center center;
  background-size: cover;
}

html.van-theme-dark .start-box {
  background-image: none;
}

.auto-width {
  max-width: 1200px;
  margin: 0 auto;
}

.join-apy-wrap .service-list {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  column-gap: 20px;
  row-gap: 20px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.join-apy-wrap li {
  position: relative;
  display: flex;
  justify-content: center;
}

.join-apy-wrap svg {
  margin-right: 15px;
  width: 34px;
  height: 34px;
}

.font-weight-bold {
  font-weight: 900;
}

.font-size-24 {
  font-size: 24px;
}

.color-main-596680 {
  color: var(--bomaos-gray-6);
}

.join-apy-wrap li p {
  font-size: 16px;
  margin-top: 10px;
}

.join-apy-wrap .box-sizing-show:after {
  position: absolute;
  content: '';
  right: -10px;
  display: block;
  width: 1px;
  height: 55px;
  background-color: var(--bomaos-gray-5);
}

.join-apy-wrap svg  {
  fill: var(--bomaos-gray-1);
}

.join-apy-wrap .service-icon-img,
.join-apy-wrap .service-icon-default {
  width: 34px;
  height: 34px;
  margin-right: 15px;
  flex-shrink: 0;
}

.join-apy-wrap .service-icon-default {
  fill: var(--bomaos-gray-6);
}


.beian-url {
  color: rgba(255, 255, 255, 0.72);
  transition: color 0.2s;
}

.beian-url:hover {
  color: #fff;
}

.police-filing {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  vertical-align: middle;
}

.police-icon {
  width: 14px;
  height: 14px;
  color: #0291fe;
}

.bomaos-tools-widget {
  border-top: 1px solid var(--bomaos-active-color);
  background-color: var(--bomaos-background-2);
  padding: 30px 0;
}

nav .title {
  color: var(--bomaos-white);
  font-size: 1.125rem;
}

nav .turn {
  margin-top: 15px;
  font-size: 1rem;
  display: flex;
  flex-direction: column;
  align-items: flex-start;

  div, a {
    margin-top: 8px;
    &:first-child {
      margin-top: 0;
    }
  }
}

nav .turn a {
  font-size: 1rem;
  color: var(--bomaos-gray-6);
  display: block;

  &:hover {
    color: var(--bomaos-gray-1);
  }
}

.icon_links {
  display: flex;
  margin-top: 20px;
}

.icon_links a {
  margin-right: 20px;
}

nav .turn .follow {
  cursor: pointer;
}

nav .turn svg {
  padding: 5px;
  background-color: var(--bomaos-text-color-2);
  border-radius: 50%;
}

.qr-img {
  margin-top: 5px;
  width: 100px;
  height: 100px;
}
</style>