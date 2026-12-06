<script setup lang="ts">
import type {Product} from "~/api/product/product/model";
import {getProduct} from "~/api/product/product";
import {getProductReviews} from "~/api/product/review";
import type {ProductSku} from "~/api/product/sku/model";
import {useProductSkuSelection} from "~/composables/useProductSkuSelection";
import type {FormInst} from "naive-ui";
import type {CreateOrdersParam, PaymentResult} from "~/api/income/orders/model";
import {createOrder} from "~/api/income/orders";
import {listPayConfigs} from "~/api/settings/pay-config";
import type {PayConfig} from "~/api/settings/pay-config/model";
import {messageLoading} from "~/utils/message-loading";
import {useMemberStore} from "~/store/useMemberStore";
import {
  CheckCircleOutlined,
  CustomerServiceOutlined,
  ExportOutlined,
  InfoCircleOutlined,
  LinkOutlined,
  ReadOutlined,
  SafetyCertificateOutlined,
  ThunderboltOutlined
} from "@ant-design/icons-vue";
import {formatAmount, getShippingTypeName, getShippingTypeTagType, parseIdList} from "~/utils/common-util";
import {useSettingStore} from "~/store/useSettingStore";
import type {StoreSetting} from "~/api/settings/store-setting/model";
import {useFeatureSettings} from "~/composables/useFeatureSettings";

const requestURL = useRequestURL();
const route = useRoute();
const token = useCookie("token");

/**
 * 面包屑默认文字色对比度不足，这里跟随主题切换：
 * 浅色用加深的灰，深色用提亮的灰；hover 使用加深/提亮的主题色。
 */
const breadcrumbThemeOverrides = {
  itemTextColor: 'var(--bomaos-breadcrumb-text)',
  itemTextColorActive: 'var(--bomaos-breadcrumb-text)',
  itemTextColorHover: 'var(--bomaos-color-primary-text)',
  itemTextColorPressed: 'var(--bomaos-color-primary-text)',
  separatorColor: 'var(--bomaos-breadcrumb-text)'
};

const settingStore = useSettingStore();
const setting = settingStore.setting || ({} as StoreSetting);
const productReviewEnabled = computed(
    () => Number(settingStore.setting?.enableProductReview ?? 1) === 1
);

/** 评论 Tab 支持 ?tab=reviews 直达，SSR 时也能直接选中 */
const tabQuery = Array.isArray(route.query.tab) ? route.query.tab[0] : route.query.tab;
const activeTab = ref(
    tabQuery === 'reviews' && productReviewEnabled.value ? '用户评论' : '商品详情'
);
const onTabChange = (value: string | number) => {
  const tab = String(value);
  const query: Record<string, any> = {...route.query};
  if (tab === '用户评论' && productReviewEnabled.value) {
    query.tab = 'reviews';
  } else {
    delete query.tab;
  }
  const currentTab = Array.isArray(route.query.tab)
      ? route.query.tab[0]
      : route.query.tab;
  const nextTab = tab === '用户评论' && productReviewEnabled.value
      ? 'reviews'
      : undefined;
  if (currentTab === nextTab) {
    return;
  }
  navigateTo({path: route.path, query, hash: route.hash}, {replace: true});
};
watch(
    () => route.query.tab,
    (value) => {
      const tab = Array.isArray(value) ? value[0] : value;
      activeTab.value = tab === 'reviews' && productReviewEnabled.value
          ? '用户评论'
          : '商品详情';
    }
);
watch(productReviewEnabled, (enabled) => {
  if (!enabled) {
    activeTab.value = '商品详情';
  }
});

const { features } = useFeatureSettings();
if (!setting) {
  useSettingStore().fetchSettingInfo()
}

const { $isMobile, $isDesktop, $isTablet } = useNuxtApp();
const memberStore = useMemberStore();
if (token.value) {
  memberStore.fetchMemberInfo();
}

const { info } = storeToRefs(useMemberStore());
const inviteUrl = computed(() => {
  const sid = info.value?.sid;
  if (!sid) return '';
  const url = new URL(route.fullPath, requestURL.origin);
  url.searchParams.set('sid', sid);
  return url.toString();
});
const estimatedRebate = computed(() =>
  unitPrice.value * (Number(info.value?.rebatePercentage ?? 0) / 100)
);

const props = defineProps<{
  // 弹窗是否打开
  uniqueLink: string;
}>();

//
const formRef = ref<FormInst | null>(null)

// 商品
const product = ref<Product>({});
const {
  activeSku,
  displayImage,
  specGroups,
  hasSpecs,
  selectValue,
  isValueSelected,
  isValueDisabled,
  applySku,
  initialize: initializeSku
} = useProductSkuSelection(product);
const category = computed(() => activeSku.value);
const money = ref<number>(0);
const paymentActiveType = ref<number>(0);
const paymentList = ref<PayConfig[]>([]);

// 存储商品的单价
const unitPrice = ref<number>(0);

/**
 * 订单提交字段
 */
const { form } = useFormData<CreateOrdersParam>({
  productId: undefined,
  skuId: undefined,
  categoryId: undefined,
  couponCode: '',
  number: undefined,
  paymentType: '',
  payConfigId: undefined,
  // 初始化动态字段对象
  dynamicFields: {},
  receiverName: '',
  receiverPhone: '',
  receiverAddress: '',
  agreement: false
})

const rules = reactive({
  number: {
    type: 'number',
    required: true,
    trigger: ['blur', 'change'],
    message: '请输入购买的商品数量'
  },
  paymentType: {
    required: true,
    trigger: ['blur', 'input'],
    message: '请选择支付方式'
  }
})

/**
 * 是否实物发货
 */
const isPhysical = computed(() => {
  const type = hasSpecs.value
      ? activeSku.value?.shippingType
      : product.value.shippingType;
  return type === 2;
});

/** 当前 SKU / 商品的发货方式 */
const shippingType = computed(() =>
    hasSpecs.value ? category.value?.shippingType : product.value.shippingType
);
const shippingName = computed(() => getShippingTypeName(shippingType.value));
const shippingTagType = computed(() => getShippingTypeTagType(shippingType.value));

/** 当前 SKU / 商品的库存 */
const stockCount = computed(() =>
    hasSpecs.value ? category.value?.unusedCount : product.value.unusedCount
);
const stockDisplay = computed(() => {
  const stock = stockCount.value;
  if (stock === undefined || stock === null) {
    return '—';
  }
  return stock > 0 ? stock : '不足';
});

/** 最低起购数量 */
const minBuy = computed(() =>
    hasSpecs.value ? category.value?.minPurchaseQuantity : product.value.minPurchaseQuantity
);

/** 销量 */
const salesVolume = computed(() => Number(product.value.salesVolume ?? 0));


/**
 * 复制链接
 */
const onCopyUrl = (value: string) => {
  if (!value) {
    message.warning('分享链接尚未加载完成');
    return;
  }
  if (!navigator.clipboard) {
    message.warning("当前浏览器不支持复制，请手动复制");
    return;
  }
  navigator.clipboard.writeText(value)
      .then(() => {
        message.success('复制成功')
      })
      .catch(err => {
        message.error('复制失败')
      });
}
/**
 * 公告详情
 */
const showPlacardDialog = ref<boolean>(false);
const openPlacardDialog = () => {
  showPlacardDialog.value = true
}

/* 记录已读，同一商品 30 天内不再自动弹出公告 */
const placardCookieName = (productId?: number) => `placard_ack_${productId}`;
const hasAcknowledgedPlacard = (productId?: number) => {
  if (!productId || process.server) return false;
  return document.cookie
      .split('; ')
      .some((item) => item.startsWith(`${placardCookieName(productId)}=1`));
};
const acknowledgePlacard = () => {
  const productId = product.value.productId;
  if (!productId || process.server) return;
  document.cookie = `${placardCookieName(productId)}=1; path=/; max-age=${60 * 60 * 24 * 30}; SameSite=Lax`;
};
let placardTimer: ReturnType<typeof setTimeout> | null = null;
onBeforeUnmount(() => {
  if (placardTimer) {
    clearTimeout(placardTimer);
    placardTimer = null;
  }
});

/**
 * 查询商品
 * useAsyncData 会把请求异常放到 error 中，不会 reject，必须显式读取
 */
const {data: productData, error: productError} = await useAsyncData(
    `read_product_${props.uniqueLink}`,
    () => getProduct(props.uniqueLink),
    {default: () => null}
)

product.value = (productData.value ?? {}) as Product;

if (product.value.productId) {
  form.productId = product.value.productId;
  const skuParam = route.query.sku;
  const requestedSku = Array.isArray(skuParam) ? skuParam[0] : skuParam;
  const initialSku = initializeSku(requestedSku);
  const initialPrice = Number(initialSku?.price ?? product.value.price ?? 0);
  money.value = initialPrice;
  unitPrice.value = initialPrice;
  form.skuId = initialSku?.skuId;
  form.categoryId = initialSku?.skuId;
  form.number = initialSku?.minPurchaseQuantity ?? product.value.minPurchaseQuantity;

  /**
   * 是否打开公告
   */
  if (product.value.isPlacard === 1 && !hasAcknowledgedPlacard(product.value.productId)) {
    placardTimer = setTimeout(() => {
      showPlacardDialog.value = true;
      placardTimer = null;
    }, 500)
  }
}

/**
 * 评论 Tab 数量与评论组件共用同一个 useAsyncData key，
 * 保证 SSR 只请求一次，首屏 Tab 就能显示评论数量。
 */
const {data: reviewTabSummary} = await useAsyncData(
    `product_reviews_${product.value.productId ?? 0}`,
    () => {
      if (!product.value.productId || !productReviewEnabled.value) {
        return Promise.resolve(null);
      }
      return getProductReviews({
        productId: product.value.productId,
        page: 1,
        limit: 5
      });
    },
    {default: () => null}
);
const reviewTabLabel = computed(
    () => `用户评论 (${Number(reviewTabSummary.value?.count ?? 0)})`
);

/**
 * 获取支付渠道列表
 */
const productPayConfigIds = parseIdList(product.value.payConfigIds);
await useAsyncData("read_pay_config", async () => listPayConfigs()).then((d) => {
  paymentList.value = (d.data.value ?? []).filter((config) => {
    // 商品指定了支付方式时，只保留选中的配置
    if (productPayConfigIds.length > 0 &&
        !productPayConfigIds.includes(Number(config.id))) {
      return false;
    }
    // 判断是否开启商品
    if (config.isProduct === 1) {
      // 如果开启商品，根据设备类型进一步过滤
      if ($isMobile() || $isTablet()) {
        return config.isMobile === 1; // 过滤支持移动端的配置
      } else if ($isDesktop()) {
        return config.isDesktop === 1; // 过滤支持电脑端的配置
      }
    }
    return false; // 如果设备类型不明确，不显示任何配置
  });
})

/**
 * 把当前规格同步到地址栏，刷新/分享链接后 SSR 能直接选中对应规格
 */
function updateSkuQuery(skuId?: number) {
  if (skuId == null) {
    return;
  }
  const sku = String(skuId);
  const currentParam = route.query.sku;
  const currentSku = Array.isArray(currentParam) ? currentParam[0] : currentParam;
  if (String(currentSku ?? '') === sku) {
    return;
  }
  navigateTo({
    path: route.path,
    query: {...route.query, sku},
    hash: route.hash
  }, {replace: true});
}

/** 点击规格值 */
const onSelectSpecValue = (groupId: number, valueId: number) => {
  if (!selectValue(groupId, valueId)) {
    return;
  }
  if (activeSku.value) {
    updateSkuQuery(activeSku.value.skuId);
  }
};

// 浏览器前进/后退或手动修改 ?sku= 时同步选中规格
watch(() => route.query.sku, (value) => {
  const sku = Array.isArray(value) ? value[0] : value;
  if (!sku) {
    return;
  }
  const nextSku = (product.value.skuList ?? []).find(
      (item) =>
          String(item.skuId) === String(sku) ||
          String(item.legacyCategoryId ?? '') === String(sku)
  );
  if (!nextSku || nextSku.skuId === activeSku.value?.skuId) {
    return;
  }
  applySku(nextSku);
});

/**
 * 切换支付方式
 * @param value
 */
const onSwitchPayment = (value: PayConfig) => {
  paymentActiveType.value = value.id as number;
  form.paymentType = value.driver as string;
  form.payConfigId = value.id;
}

/**
 * 快捷选择购买数量
 * @param value
 */
const onSwitchWholesale = (value: number) => {
  console.log(value)
  form.number = value;
}

/**
 * 处理自定义输入框配置
 * @param value
 */
const processedCustomData = (value?: string | null) => {
  if (!value) {
    return [] as string[][];
  }
  return value
      .split('\n')
      .map(item => item.split('='))
      .filter(item => item[0]?.trim());
};

const dynamicInputSource = computed(() => {
  if (!hasSpecs.value && product.value.customInputEnabled === 1) {
    return product.value.customInput;
  } else if (hasSpecs.value && activeSku.value?.customInputEnabled === 1) {
    return activeSku.value?.customInput;
  }
  return '';
});

/**
 * 处理原始价格配置字符串，转换成 PriceConfig 数组。
 * @param value 原始配置字符串
 * @returns 转换后的价格配置数组
 */
const processPriceConfig = (value?: string | null): PriceConfig[] => {
  if (!value) {
    return [];
  }
  return value
      .split('\n')
      .map(item => {
        const [quantity, price] = item.split('=');
        return [parseInt(quantity, 10), parseFloat(price)] as PriceConfig;
      })
      .filter(([quantity, price]) => Number.isFinite(quantity) && Number.isFinite(price));
};

type PriceConfig = [number, number]; // [最小数量, 单价]

/**
 * 根据购买数量计算满减后的总价格。
 * @param quantity 购买数量
 * @param priceConfig 价格配置数组
 * @returns 满减后的总价格
 */
const calculateTotalPrice = (quantity: number, priceConfig: PriceConfig[]): number => {
  // 按最小数量降序排序
  priceConfig.sort((a, b) => b[0] - a[0]);

  // 检查是否达到最低批发数量
  if (priceConfig.length > 0 && quantity < priceConfig[priceConfig.length - 1][0]) {
    // 数量小于最低批发数量，使用原价
    return parseFloat((quantity * unitPrice.value).toFixed(2));
  }

  for (const [minQuantity, unitPrice] of priceConfig) {
    if (quantity >= minQuantity) {
      // 保留两位小数并转换回数字
      return parseFloat((quantity * unitPrice).toFixed(2));
    }
  }

  // 如果没有符合的折扣区间，使用原价
  return parseFloat((quantity * unitPrice.value).toFixed(2));
};

/**
 * 商品数量处理
 */
const onChangeNumber = (v: number) => {
  const quantity = Number(v);
  if (!Number.isFinite(quantity) || quantity < 0) {
    money.value = 0;
    return;
  }
  if (hasSpecs.value && activeSku.value?.wholesaleEnabled === 1 && !product.value.resellerSite) {
    // 多规格商品按当前 SKU 的批发配置计价
    const priceConfig = processPriceConfig(activeSku.value?.wholesaleConfig as string);
    money.value = calculateTotalPrice(v, priceConfig);
  } else if (!hasSpecs.value && product.value.wholesaleEnabled === 1 && !product.value.resellerSite) {
    // 如果商品未启用品类，但启用了批发
    const priceConfig = processPriceConfig(product.value?.wholesaleConfig as string);
    money.value = calculateTotalPrice(v, priceConfig);
  } else {
    money.value = parseFloat((unitPrice.value * v).toFixed(2));
  }
}

/**
 * 监听商品数量变化
 */
watch(() => form.number, (number) => {
  onChangeNumber(number as number);
})

/**
 * 初始自动计算商品价格
 */
onChangeNumber(
    hasSpecs.value
        ? Number(activeSku.value?.minPurchaseQuantity ?? 1)
        : Number(product.value.minPurchaseQuantity ?? 1)
);

/**
 * 切换 SKU 后刷新展示与表单字段
 */
watch(activeSku, (sku) => {
  if (!sku) return;
  form.skuId = sku.skuId;
  form.categoryId = sku.skuId;
  form.number = Number(sku.minPurchaseQuantity ?? 1);
  form.dynamicFields = {};
  const price = Number(sku.price ?? 0);
  unitPrice.value = price;
  onChangeNumber(form.number);
});

const minValue = computed(() => {
  if (!hasSpecs.value) {
    if (product.value.unusedCount === 0) return 0;
    return Math.min(
        Number(product.value.unusedCount ?? 0),
        Number(product.value.minPurchaseQuantity ?? 1)
    );
  }
  const stock = Number(activeSku.value?.unusedCount ?? 0);
  if (stock === 0) return 0;
  return Math.min(stock, Number(activeSku.value?.minPurchaseQuantity ?? 1));
});

const maxValue = computed(() => {
  if (!hasSpecs.value) {
    const stock = Number(product.value.unusedCount ?? 0);
    if (stock <= 0) return 0;
    return product.value.maxPurchaseQuantity == null
        ? stock
        : Math.min(stock, Number(product.value.maxPurchaseQuantity));
  }
  const stock = Number(activeSku.value?.unusedCount ?? 0);
  if (stock <= 0) return 0;
  return activeSku.value?.maxPurchaseQuantity == null
      ? stock
      : Math.min(stock, Number(activeSku.value.maxPurchaseQuantity));
});

const showChecked = ref<boolean>(false);
const agreementChecked = ref<boolean>(false);

/**
 * 用户协议
 */
const onChecked = (e:Event) => {
  console.log(e.target?.checked)
  if (!e.target?.checked) {
    form.agreement = e.target?.checked;
    return
  }
  agreementChecked.value = e.target?.checked;
  showChecked.value = true;
}

/**
 * 同意协议
 */
const onAgreeAgreement = (checked: boolean) => {
  form.agreement = checked
}

/**
 * 提交按钮加载
 */
const submitLoading = ref<boolean>(false);

const showSubmitDialog = ref<boolean>(false);
const paymentResult = ref<PaymentResult>({});

/**
 * 提交订单，并且支付
 */
const onSubmit = () => {
  if (submitLoading.value) {
    return;
  }
  submitLoading.value = true;
  if (!token.value || !info) {
    submitLoading.value = false;
    message.warning('您还未登陆、请先登陆！');
    navigateTo({path: '/login', query: {from: route.fullPath}});
    return;
  }
  if (setting.isAgreementEnabled === 1 && !form.agreement) {
    submitLoading.value = false;
    message.error('请先同意本站售后协议！');
    return;
  }
  if (!form.paymentType) {
    submitLoading.value = false;
    message.error('请选择支付方式！');
    return;
  }
  if (isPhysical.value &&
      (!form.receiverName?.trim() || !form.receiverPhone?.trim() || !form.receiverAddress?.trim())) {
    submitLoading.value = false;
    message.error('请填写完整的收货信息！');
    return;
  }
  if (!formRef.value) {
    submitLoading.value = false;
    message.error('表单尚未加载完成，请刷新页面后重试');
    return;
  }
  formRef.value.validate((errors) => {
    if (!errors) {
      const hide = messageLoading('正在创建订单...', 0);
      createOrder(form).then((d) => {
        hide();
        submitLoading.value = false;
        switch (d.paymentType) {
          case 'balance':
            message.success('使用金额支付成功！');
            setTimeout(() => {
              navigateTo('/user/orders')
            }, 1500);
            break;
          default:
            message.success('订单创建完成、正在前往支付');
            setTimeout(() => {
              showSubmitDialog.value = true;
              paymentResult.value = d;
            }, 1500);
            break;
        }
      }).catch((error) => {
        hide();
        submitLoading.value = false;
        message.error(error.message);
      })
    } else {
      submitLoading.value = false;
    }
  })
}

/**
 * SEO / GEO 统一输出
 * 商品不存在或未上架返回 404；接口故障返回 503，避免临时故障导致商品被误删收录
 */
const productErrorStatus = (productError.value as unknown as { statusCode?: number } | null)?.statusCode;
const httpStatus = product.value.productId
    ? (product.value.status === 1 ? 200 : 404)
    : (productErrorStatus === 404 ? 404 : 503);

useProductSeo({product, sku: category, httpStatus});
</script>

<template>
  <div class="container">
    <div v-if="product && product.status === 1" style="margin: 15px 0; min-height: calc(100vh - 461px)">
      <n-breadcrumb :theme-overrides="breadcrumbThemeOverrides">
        <n-breadcrumb-item><nuxt-link to="/">全部商品</nuxt-link></n-breadcrumb-item>
        <n-breadcrumb-item>{{ product.classifyName }}</n-breadcrumb-item>
        <n-breadcrumb-item>{{ product.name }}</n-breadcrumb-item>
      </n-breadcrumb>
      <div style="margin-top: 15px">
        <n-row gutter="15" style="display: block;">
          <n-col :span="16">
            <a-space :size="15" direction="vertical" style="width: 100%">
              <n-card
                  :bordered="false"
                  :segmented="{
                  content: true,
                  footer: 'soft'
                }"
                  style="height: 100%"
                  :header-style="{padding: 0, fontSize: 'inherit'}"
              >
                <template #action>
                  <div class="product-action-bar">
                    <div class="product-trust">
                            <span v-if="shippingName !== '未知'" class="product-trust__item">
                              <thunderbolt-outlined />
                              {{ shippingName }}
                            </span>
                      <span class="product-trust__item">
                              <safety-certificate-outlined />
                              售后保障
                            </span>
                      <span class="product-trust__item">
                              <customer-service-outlined />
                              人工客服
                            </span>
                      <span class="product-trust__item">
                              <check-circle-outlined />
                              安全支付
                            </span>
                    </div>
                    <a-popover placement="bottomRight" trigger="click" style="z-index: 10">
                      <template #content>
                        <div class="popover-box">
                          <div class="qrcode">
                            <a-qrcode :value="requestURL.origin + route.fullPath" :size="95" />
                          </div>
                          <div class="content">
                            <a-space direction="vertical" :size="15" style="width: 100%">
                              <a-input :value="requestURL.origin + route.fullPath" size="large" style="width: 100%" disabled/>
                              <a-button
                                  :icon="h(LinkOutlined)"
                                  size="large"
                                  block
                                  @click="onCopyUrl(requestURL.origin + route.fullPath)"
                              >
                                复制分享链接
                              </a-button>
                            </a-space>
                          </div>
                        </div>
                        <div v-if="token && info && features.inviteRebate">
                          <a-divider style="margin: 15px 0" />
                          <a-space direction="vertical" :size="15">
                            <div style="display: flex; flex-direction: row; align-items: center; justify-content: space-between;">
                              <h4>推广链接</h4>
                              <n-gradient-text
                                  gradient="linear-gradient(90deg, #A0CFFF, #409EFF 25%, #A0CFFF 50%, #409EFF 75%, #A0CFFF)"
                              >
                                预估收入: ¥ {{ estimatedRebate.toFixed(2) }}
                              </n-gradient-text>
                            </div>
                            <div class="bomaos-row">
                              <a-input :value="inviteUrl" size="large" disabled/>
                              <a-button size="large" @click="onCopyUrl(inviteUrl)">复制链接</a-button>
                            </div>
                          </a-space>
                        </div>
                      </template>
                      <a-button class="product-share-btn" :icon="h(ExportOutlined)">
                        {{ (token && info && features.inviteRebate) ? '分享返利' : '分享' }}
                      </a-button>
                    </a-popover>
                  </div>
                </template>
                <template #header>
                  <div class="product-hero">
                    <div class="product-hero__cover">
                      <common-image-zoom
                          :src="displayImage"
                          :alt="product.name"
                          :width="190"
                          :height="190"
                          :radius="0"
                      />
                    </div>
                    <div class="product-hero__main">
                          <div class="product-hero__tags">
                            <n-tag v-if="product.classifyName" size="small" :bordered="false">
                              {{ product.classifyName }}
                            </n-tag>
                            <n-tag
                                v-if="shippingName !== '未知'"
                                size="small"
                                :bordered="false"
                                :type="shippingTagType"
                            >
                              {{ shippingName }}
                            </n-tag>
                            <n-tag
                                v-if="stockCount !== undefined && stockCount > 0 && stockCount <= 5"
                                size="small"
                                :bordered="false"
                                type="warning"
                            >
                              仅剩 {{ stockCount }} 件
                            </n-tag>
                            <n-tag
                                v-if="product.isPlacard === 1"
                                size="small"
                                :bordered="false"
                                type="error"
                                style="cursor: pointer"
                                @click="openPlacardDialog"
                            >
                              公告
                            </n-tag>
                          </div>
                          <h1 class="product-title">{{ product.name }}</h1>
                          <p class="product-desc">
                            <n-ellipsis :line-clamp="2" :tooltip="false">
                              {{ product.description }}
                            </n-ellipsis>
                          </p>
                          <div class="product-price-row">
                            <div class="product-price">
                              <span class="product-price__symbol">¥</span>
                              <span class="product-price__value">{{ unitPrice.toFixed(2) }}</span>
                              <span class="product-price__unit">/ 件</span>
                            </div>
                            <div class="product-stats">
                              <span class="product-stat">
                                <strong :class="{ 'is-warning': stockCount === 0 }">{{ stockDisplay }}</strong>
                                库存
                              </span>
                              <n-divider v-if="salesVolume > 0" vertical/>
                              <span v-if="salesVolume > 0" class="product-stat">
                                <strong>{{ salesVolume }}</strong>
                                已售
                              </span>
                              <n-divider vertical/>
                              <span class="product-stat">
                                <strong>{{ minBuy ?? 1 }}</strong>
                                起购
                              </span>
                            </div>
                          </div>
                          <div class="sku-specs" v-if="hasSpecs">
                            <div class="sku-spec-group" v-for="group in specGroups" :key="group.groupId">
                              <div class="sku-spec-label">{{ group.name }}</div>
                              <div class="sku-spec-values">
                                <button
                                    type="button"
                                    v-for="value in group.values"
                                    :key="value.valueId"
                                    class="sku-spec-value"
                                    :class="{
                                      active: isValueSelected(group.groupId, value.valueId),
                                      disabled: isValueDisabled(group.groupId, value.valueId)
                                    }"
                                    :disabled="isValueDisabled(group.groupId, value.valueId)"
                                    @click="onSelectSpecValue(group.groupId, value.valueId)"
                                >
                                  <img v-if="value.image" :src="value.image" :alt="value.value" />
                                  <span>{{ value.value }}</span>
                                </button>
                              </div>
                            </div>
                          </div>
                    </div>
                  </div>
                </template>

              </n-card>
              <n-card
                  :bordered="false"
                  content-style="padding: 0;"
              >
                <n-tabs
                    v-model:value="activeTab"
                    type="line"
                    size="large"
                    :bar-width="20"
                    :tabs-padding="20"
                    animated
                    :pane-style="{ padding: '20px', width: 'auto' }"
                    @update:value="onTabChange"
                >
                  <template #suffix>
                    <div class="hot-wrapper">
                      <svg viewBox="0 0 24 24" width="1.2em" height="1.2em" class="mr-4px"><path d="M11.488 21.754c.294.157.663.156.957-.001c8.012-4.304 8.581-12.713 8.574-15.104a.988.988 0 0 0-.596-.903l-8.05-3.566a1.005 1.005 0 0 0-.813.001L3.566 5.747a.99.99 0 0 0-.592.892c-.034 2.379.445 10.806 8.514 15.115zM8.674 10.293l2.293 2.293l4.293-4.293l1.414 1.414l-5.707 5.707l-3.707-3.707l1.414-1.414z" fill="currentColor"></path></svg>
                      <span style="margin-left: 5px">人工客服 · 老牌卖家 · 给您更多售后保障</span>
                    </div>
                  </template>
                  <n-tab-pane name="商品详情" display-directive="show">
                    <div class="detail-tip">
                      <info-circle-outlined />
                      <span>下单前请仔细阅读商品说明，购买即视为认可商品描述。</span>
                    </div>
                    <common-view-md :content="product.details as string" demote-h1 />
                  </n-tab-pane>
                  <n-tab-pane
                      v-if="productReviewEnabled"
                      name="用户评论"
                      :tab="reviewTabLabel"
                      display-directive="show"
                  >
                    <common-product-reviews
                        :product-id="product.productId"
                        :initial-summary="reviewTabSummary"
                    />
                  </n-tab-pane>
                </n-tabs>
              </n-card>
            </a-space>
          </n-col>
          <n-col :span="8" class="sticky">
            <a-space :size="15" direction="vertical" style="width: 100%">
              <!-- 已开启商品规格的批发价格 -->
              <template v-if="hasSpecs">
                <template v-if="category">
                  <template v-if="category.wholesaleEnabled === 1 && !product.resellerSite">
                    <n-card
                        title="批发价格"
                        :bordered="false"
                        :segmented="{
                          content: true,
                          footer: 'soft'
                        }"
                        :header-style="{padding: '13px 20px'}"
                        :content-style="{padding: '0px'}"
                    >
                      <template #header-extra>
                        <svg viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg" width="25" height="25">
                          <path d="M879.786667 421.077333l-24.746667-24.746666c-11.946667-11.946667-18.773333-28.16-18.773333-45.226667v-34.986667c0-70.826667-57.6-128.426667-128.426667-128.426666h-34.986667c-17.066667 0-33.28-6.4-45.226666-18.773334l-24.746667-24.746666a129.024 129.024 0 0 0-181.76 0l-24.746667 24.746666c-11.946667 12.373333-28.16 18.773333-45.226666 18.773334h-34.986667c-70.826667 0-128.426667 57.6-128.426667 128.426666v34.986667c0 17.066667-6.4 33.28-18.773333 45.226667l-24.746667 24.746666c-24.32 24.32-37.546667 56.746667-37.546666 90.88 0 34.133333 13.226667 66.56 37.546666 90.88l24.746667 24.746667c12.373333 11.946667 18.773333 28.16 18.773333 45.226667v34.986666c0 70.826667 57.6 128.426667 128.426667 128.426667h34.986667c17.066667 0 33.28 6.4 45.226666 18.773333l24.746667 24.746667c25.173333 25.173333 58.026667 37.546667 90.88 37.546667 32.853333 0 65.706667-12.373333 90.88-37.546667l24.746667-24.746667c11.946667-12.373333 28.16-18.773333 45.226666-18.773333h34.986667c70.826667 0 128.426667-57.6 128.426667-128.426667v-34.986666c0-17.066667 6.826667-33.28 18.773333-45.226667l24.746667-24.746667c24.32-24.32 37.546667-56.746667 37.546666-90.88 0-34.133333-13.226667-66.56-37.546666-90.88zM405.333333 351.957333a53.333333 53.333333 0 1 1 0 106.666667 53.333333 53.333333 0 0 1 0-106.666667z m213.333334 320a53.333333 53.333333 0 1 1 0-106.709333 53.333333 53.333333 0 0 1 0 106.666667z m51.626666-257.706666l-256 256c-8.533333 8.106667-19.2 12.373333-30.293333 12.373333-10.666667 0-21.76-4.266667-30.293333-12.373333-16.64-16.64-16.64-43.946667 0-60.586667l256-256c17.066667-16.64 43.946667-16.64 60.586666 0 16.64 16.64 16.64 43.946667 0 60.586667z" fill="#FFC130"></path>
                          <path d="M799.36 226.090667a128 128 0 0 1 36.906667 90.026666v34.986667c0 17.066667 6.826667 33.28 18.773333 45.226667l24.746667 24.746666c4.437333 4.437333 8.533333 9.173333 12.245333 14.165334L435.242667 891.989333a129.194667 129.194667 0 0 1-14.122667-12.245333l-24.746667-24.746667c-11.946667-12.373333-28.16-18.773333-45.226666-18.773333h-34.986667a128 128 0 0 1-90.026667-36.906667l128.426667-128.298666c8.405333 7.594667 19.114667 11.605333 29.44 11.605333 11.093333 0 21.76-4.266667 30.293333-12.373333l256-256c16.64-16.64 16.64-43.946667 0-60.586667l0.725334 0.810667z m-180.693333 339.2a53.333333 53.333333 0 1 0 0 106.666666 53.333333 53.333333 0 0 0 0-106.666666z" fill="#FFC745"></path>
                          <path d="M590.506667 133.290667c4.309333 3.328 8.448 6.954667 12.373333 10.88l24.746667 24.746666c11.946667 12.373333 28.16 18.773333 45.226666 18.773334h34.986667c35.84 0 68.266667 14.72 91.605333 38.485333l-128.426666 128.341333-0.725334-0.853333a42.922667 42.922667 0 0 0-56.490666-3.541333l-4.096 3.541333-256 256a43.008 43.008 0 0 0 0.853333 61.354667l-128.341333 128.384a128.042667 128.042667 0 0 1-38.485334-91.605334v-34.986666c0-17.066667-6.4-33.28-18.773333-45.226667l-24.746667-24.746667a129.408 129.408 0 0 1-10.88-12.373333zM405.333333 352a53.333333 53.333333 0 1 0 0 106.666667 53.333333 53.333333 0 0 0 0-106.666667z" fill="#FFCD59"></path>
                          <path d="M421.12 144.170667a129.152 129.152 0 0 1 169.386667-10.88L133.418667 590.506667a127.872 127.872 0 0 1-26.709334-78.549334c0-34.133333 13.226667-66.56 37.546667-90.88l24.746667-24.746666c12.373333-11.946667 18.773333-28.16 18.773333-45.226667v-34.986667c0-70.826667 57.6-128.426667 128.426667-128.426666h34.986666c17.066667 0 33.28-6.4 45.226667-18.773334z" fill="#FFD982"></path>
                        </svg>
                      </template>
                      <div
                          class="nav-item"
                          v-for="(item, index) in processPriceConfig(category?.wholesaleConfig as string)"
                          :key="index"
                          @click="onSwitchWholesale(item[0])"
                      >
                        <div class="nav-cell__title">
                          <div :style="{ fontSize: '15px', fontWeight: 'normal', display: 'flex', alignItems: 'center'}">
                            <n-ellipsis :line-clamp="1" :tooltip="false">
                              购买{{ item[0] }}个以上
                            </n-ellipsis>
                          </div>
                          <n-tag :bordered="false" size="small" type="success">
                            每个{{ item[1] }}金额
                          </n-tag>
                        </div>
                      </div>
                    </n-card>
                  </template>
                </template>
              </template>
              <template v-else-if="!hasSpecs && product.wholesaleEnabled === 1 && !product.resellerSite">
                <n-card
                    title="批发价格"
                    :bordered="false"
                    :segmented="{
                      content: true,
                      footer: 'soft'
                    }"
                    :header-style="{padding: '13px 20px'}"
                    :content-style="{padding: '0px'}"
                >
                  <template #header-extra>
                    <svg viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg" width="25" height="25">
                      <path d="M879.786667 421.077333l-24.746667-24.746666c-11.946667-11.946667-18.773333-28.16-18.773333-45.226667v-34.986667c0-70.826667-57.6-128.426667-128.426667-128.426666h-34.986667c-17.066667 0-33.28-6.4-45.226666-18.773334l-24.746667-24.746666a129.024 129.024 0 0 0-181.76 0l-24.746667 24.746666c-11.946667 12.373333-28.16 18.773333-45.226666 18.773334h-34.986667c-70.826667 0-128.426667 57.6-128.426667 128.426666v34.986667c0 17.066667-6.4 33.28-18.773333 45.226667l-24.746667 24.746666c-24.32 24.32-37.546667 56.746667-37.546666 90.88 0 34.133333 13.226667 66.56 37.546666 90.88l24.746667 24.746667c12.373333 11.946667 18.773333 28.16 18.773333 45.226667v34.986666c0 70.826667 57.6 128.426667 128.426667 128.426667h34.986667c17.066667 0 33.28 6.4 45.226666 18.773333l24.746667 24.746667c25.173333 25.173333 58.026667 37.546667 90.88 37.546667 32.853333 0 65.706667-12.373333 90.88-37.546667l24.746667-24.746667c11.946667-12.373333 28.16-18.773333 45.226666-18.773333h34.986667c70.826667 0 128.426667-57.6 128.426667-128.426667v-34.986666c0-17.066667 6.826667-33.28 18.773333-45.226667l24.746667-24.746667c24.32-24.32 37.546667-56.746667 37.546666-90.88 0-34.133333-13.226667-66.56-37.546666-90.88zM405.333333 351.957333a53.333333 53.333333 0 1 1 0 106.666667 53.333333 53.333333 0 0 1 0-106.666667z m213.333334 320a53.333333 53.333333 0 1 1 0-106.709333 53.333333 53.333333 0 0 1 0 106.666667z m51.626666-257.706666l-256 256c-8.533333 8.106667-19.2 12.373333-30.293333 12.373333-10.666667 0-21.76-4.266667-30.293333-12.373333-16.64-16.64-16.64-43.946667 0-60.586667l256-256c17.066667-16.64 43.946667-16.64 60.586666 0 16.64 16.64 16.64 43.946667 0 60.586667z" fill="#FFC130"></path>
                      <path d="M799.36 226.090667a128 128 0 0 1 36.906667 90.026666v34.986667c0 17.066667 6.826667 33.28 18.773333 45.226667l24.746667 24.746666c4.437333 4.437333 8.533333 9.173333 12.245333 14.165334L435.242667 891.989333a129.194667 129.194667 0 0 1-14.122667-12.245333l-24.746667-24.746667c-11.946667-12.373333-28.16-18.773333-45.226666-18.773333h-34.986667a128 128 0 0 1-90.026667-36.906667l128.426667-128.298666c8.405333 7.594667 19.114667 11.605333 29.44 11.605333 11.093333 0 21.76-4.266667 30.293333-12.373333l256-256c16.64-16.64 16.64-43.946667 0-60.586667l0.725334 0.810667z m-180.693333 339.2a53.333333 53.333333 0 1 0 0 106.666666 53.333333 53.333333 0 0 0 0-106.666666z" fill="#FFC745"></path>
                      <path d="M590.506667 133.290667c4.309333 3.328 8.448 6.954667 12.373333 10.88l24.746667 24.746666c11.946667 12.373333 28.16 18.773333 45.226666 18.773334h34.986667c35.84 0 68.266667 14.72 91.605333 38.485333l-128.426666 128.341333-0.725334-0.853333a42.922667 42.922667 0 0 0-56.490666-3.541333l-4.096 3.541333-256 256a43.008 43.008 0 0 0 0.853333 61.354667l-128.341333 128.384a128.042667 128.042667 0 0 1-38.485334-91.605334v-34.986666c0-17.066667-6.4-33.28-18.773333-45.226667l-24.746667-24.746667a129.408 129.408 0 0 1-10.88-12.373333zM405.333333 352a53.333333 53.333333 0 1 0 0 106.666667 53.333333 53.333333 0 0 0 0-106.666667z" fill="#FFCD59"></path>
                      <path d="M421.12 144.170667a129.152 129.152 0 0 1 169.386667-10.88L133.418667 590.506667a127.872 127.872 0 0 1-26.709334-78.549334c0-34.133333 13.226667-66.56 37.546667-90.88l24.746667-24.746666c12.373333-11.946667 18.773333-28.16 18.773333-45.226667v-34.986667c0-70.826667 57.6-128.426667 128.426667-128.426666h34.986666c17.066667 0 33.28-6.4 45.226667-18.773334z" fill="#FFD982"></path>
                    </svg>
                  </template>
                  <!-- 未开启商品规格的批发价格 -->
                  <div style="display: flex; flex-direction: column;">
                    <div
                        class="nav-item"
                        v-for="(item, index) in processPriceConfig(product.wholesaleConfig as string)"
                        :key="index"
                        @click="onSwitchWholesale(item[0])"
                    >
                      <div class="nav-cell__title">
                        <div :style="{ fontSize: '15px', fontWeight: 'normal', display: 'flex', alignItems: 'center'}">
                          <n-ellipsis :line-clamp="1" :tooltip="false">
                            购买{{ item[0] }}个以上
                          </n-ellipsis>
                        </div>
                        <n-tag :bordered="false" size="small" type="success">
                          {{ item[1] }} 元/件
                        </n-tag>
                      </div>
                    </div>
                  </div>
                </n-card>
              </template>
              <n-card
                  class="purchase-card"
                  :bordered="false"
                  :segmented="{
                  content: true,
                  footer: 'soft'
                }"
                  :header-style="{padding: '0px'}"
                  :content-style="{padding: '20px'}"
              >
                <template #header>
                  <div class="purchase-head">
                    <div class="purchase-head__main">
                      <div class="purchase-head__title">购买商品</div>
                      <div class="purchase-head__desc">选择数量与支付方式后提交订单</div>
                    </div>
                  </div>
                </template>
                <n-form
                    ref="formRef"
                    :model="form"
                    :rules="rules"
                    size="large"
                >
                  <template v-if="(!hasSpecs && product?.customInputEnabled == 1) || (hasSpecs && category?.customInputEnabled == 1)">
                    <n-form-item
                        v-for="(item, index) in processedCustomData(dynamicInputSource)"
                        :key="index"
                        :label="`${item[1]}`"
                        :path="`dynamicFields.${item[0]}`"
                        :rule="{
                        required: item[2] == 'true',
                        message: `请输入${item[1]}`,
                        trigger: ['input', 'blur']
                      }"
                        :show-feedback="false"
                        style="margin-bottom: 15px"
                    >
                      <n-input v-model:value="form.dynamicFields![item[0]]" :placeholder="`请输入${item[1]}`" clearable/>
                    </n-form-item>
                  </template>
                  <n-form-item
                      v-if="!product.resellerSite"
                      label="折扣代码"
                      path="couponCode"
                      :show-feedback="false"
                      style="margin-bottom: 15px"
                  >
                    <n-input v-model:value="form.couponCode" placeholder="请输入折扣代码" />
                  </n-form-item>
                  <n-form-item
                      label="商品数量"
                      path="number"
                      :show-feedback="false"
                      style="margin-bottom: 15px"
                  >
                    <n-input-number
                        v-model:value="form.number"
                        placeholder="请输入商品数量"
                        :default-value="minValue"
                        :min="minValue"
                        :max="maxValue"
                        style="width: 100%"
                        @update:value="onChangeNumber"
                    />
                  </n-form-item>
                  <template v-if="isPhysical">
                    <n-form-item
                        label="收货人"
                        path="receiverName"
                        :show-feedback="false"
                        style="margin-bottom: 15px"
                    >
                      <n-input
                          v-model:value="form.receiverName"
                          maxlength="100"
                          placeholder="请输入收货人姓名"
                          clearable
                      />
                    </n-form-item>
                    <n-form-item
                        label="联系电话"
                        path="receiverPhone"
                        :show-feedback="false"
                        style="margin-bottom: 15px"
                    >
                      <n-input
                          v-model:value="form.receiverPhone"
                          maxlength="30"
                          placeholder="请输入收货人手机号"
                          clearable
                      />
                    </n-form-item>
                    <n-form-item
                        label="收货地址"
                        path="receiverAddress"
                        :show-feedback="false"
                        style="margin-bottom: 15px"
                    >
                      <n-input
                          v-model:value="form.receiverAddress"
                          type="textarea"
                          :autosize="{ minRows: 2, maxRows: 4 }"
                          maxlength="500"
                          placeholder="请输入省/市/区及详细收货地址"
                          clearable
                      />
                    </n-form-item>
                  </template>
                  <n-alert
                      v-if="paymentList.length === 0"
                      type="warning"
                      :bordered="false"
                      style="margin-bottom: 12px"
                  >
                    暂无可用支付方式，请稍后刷新页面重试。
                  </n-alert>
                  <n-form-item
                      label="支付方式"
                      path="paymentType"
                      :show-feedback="false"
                      :style="setting.isAgreementEnabled === 1 ? {marginBottom: '15px'} : {}"
                  >
                    <n-row :gutter="[10, 10]">
                      <n-col
                          :span="24"
                          v-for="payment in paymentList"
                          :key="payment.id"
                      >
                        <common-check-item
                            :checked="paymentActiveType == payment.id"
                            :on-toggle="() => onSwitchPayment(payment)"
                            :tips="payment.driver !== 'balance' ? false : !!token"
                            :tips-text="'余额: ' + formatAmount(info?.balance)"
                        >
                          <div
                              class="payment-btn"
                              style="display: flex; align-items: center; justify-content: center"
                          >
                            <n-image
                                width="20"
                                height="20"
                                object-fit="contain"
                                :src="getNameAndColor(payment?.driver as string).icon"
                                :alt="payment.name"
                                :preview-disabled="true"
                            />
                            <span style="margin-left: 8px; font-size: 17px">{{ payment.name }}</span>
                          </div>
                        </common-check-item>
                      </n-col>
                    </n-row>
                  </n-form-item>
                  <a-checkbox
                      v-if="setting.isAgreementEnabled === 1"
                      :checked="form.agreement"
                      size="large"
                      @change="onChecked"
                  >
                    我已阅读并承诺遵守本站售后协议
                  </a-checkbox>
                </n-form>
                <template #action>
                  <div class="footer-bar">
                    <div class="money">
                      <span class="small">¥</span>
                      <span style="font-size: 25px; font-weight: bold;">{{ money.toFixed(2) }}</span>
                    </div>
                    <n-button
                        icon-placement="left"
                        round
                        strong
                        secondary
                        type="primary"
                        size="large"
                        :loading="submitLoading"
                        v-debounce="onSubmit"
                    >
                      <template #icon>
                        <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="-3 -4 24 24">
                          <path fill="currentColor" d="M7 16a2 2 0 1 1 0-4a2 2 0 0 1 0 4m7 0a2 2 0 1 1 0-4a2 2 0 0 1 0 4M.962 1.923A.962.962 0 0 1 .962 0h1.151c.902 0 1.682.626 1.878 1.506l1.253 5.642c.196.88.976 1.506 1.878 1.506h7.512l1.442-5.77H6.731a.962.962 0 0 1 0-1.922h9.345a1.923 1.923 0 0 1 1.866 2.39L16.5 9.12a1.923 1.923 0 0 1-1.866 1.457H7.122a3.846 3.846 0 0 1-3.755-3.012L2.113 1.923z"/>
                        </svg>
                      </template>
                      {{ token ? '提交订单' : '请先登录' }}
                    </n-button>
                  </div>
                </template>
              </n-card>

            </a-space>
          </n-col>
        </n-row>
        <common-product-recommendations
            v-if="product.productId"
            :product-id="product.productId"
            :classify-id="product.classifyId"
            style="margin-top: 15px"
        />
      </div>
      <desktop-product-submit-dialog
          v-model:visible="showSubmitDialog"
          :payment-result="paymentResult"
          :product="product"
          :category="category"
      />
    </div>
    <div v-else class="container" style="margin: 15px">
      <n-card
          :bordered="false"
          :segmented="{
                  content: true,
                  footer: 'soft'
                }"
          style="height: 100%; min-height: calc(100vh - 431px);"
          :header-style="{padding: '0px', fontSize: 'inherit'}"
          :content-style="{padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center'}"
      >
        <div class="error">
          <n-result status="404" title="未找到商品" description="当前商品未上架呦 (๑•́ ₃ •̀๑)">
            <template #footer>
              <n-button @click="navigateTo('/')">回到首页</n-button>
            </template>
          </n-result>
        </div>
      </n-card>
    </div>
    <desktop-product-placard-dialog v-model:visible="showPlacardDialog" :product="product" @done="acknowledgePlacard"/>
    <desktop-product-agreement-dialog v-model:visible="showChecked" :checked="agreementChecked" @done="onAgreeAgreement"/>
  </div>
</template>

<style scoped lang="less">
.popover-box {
  display: flex;

  .qrcode {
    margin-right: 15px;
  }

  .content {
    width: 100%;
  }
}
:deep(.ant-card-head-title) {
  white-space: normal
}

.section-title {
  margin: 0;
  font-size: 18px;
  font-weight: 500;
  line-height: 1.5;
}

/* 商品头部 */
.product-hero {
  display: flex;
  align-items: flex-start;
  gap: 24px;
  padding: 24px;
  background: radial-gradient(
    120% 140% at 100% 0%,
    var(--bomaos-color-2) 0%,
    transparent 55%
  );
}

.product-hero__cover {
  flex: none;
  display: inline-flex;
}

.product-hero__main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.product-hero__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.product-title {
  margin: 0;
  color: var(--bomaos-color-dark);
  font-size: 24px;
  font-weight: 700;
  line-height: 1.35;
  word-break: break-word;
}

.product-desc {
  margin: 0;
  color: var(--bomaos-text-color-2);
  font-size: 14px;
  line-height: 1.7;
}

.product-price-row {
  display: flex;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 12px 24px;
  margin-top: 2px;
}

.product-price {
  display: flex;
  align-items: baseline;
  gap: 2px;
  color: #d03050;
  font-weight: 700;

  &__symbol {
    font-size: 16px;
  }

  &__value {
    font-size: 30px;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }

  &__unit {
    margin-left: 4px;
    color: var(--bomaos-text-color-2);
    font-size: 12px;
    font-weight: 400;
  }
}

.product-stats {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
}

.product-stat {
  display: inline-flex;
  align-items: baseline;
  gap: 4px;
  color: var(--bomaos-text-color-2);
  font-size: 12px;

  strong {
    color: var(--bomaos-color-dark);
    font-size: 16px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  strong.is-warning {
    color: var(--bomaos-color-primary);
  }
}

.product-action-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}

.product-share-btn {
  flex: none;
  margin-left: auto;
  border-radius: 999px;
}

.product-trust {
  display: flex;
  flex: 1;
  min-width: 0;
  flex-wrap: wrap;
  gap: 8px;
}

.product-trust__item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--bomaos-color-2);
  color: var(--bomaos-color-primary-text);
  font-size: 12px;

  .anticon {
    font-size: 12px;
  }
}

/* 购买面板 */
.purchase-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 20px;
  background: linear-gradient(
    120deg,
    var(--bomaos-color-2),
    transparent 70%
  );
}

.purchase-head__main {
  min-width: 0;
}

.purchase-head__title {
  color: var(--bomaos-color-dark);
  font-size: 16px;
  font-weight: 600;
}

.purchase-head__desc {
  margin-top: 2px;
  color: var(--bomaos-text-color-2);
  font-size: 12px;
}

/* 详情区 */
.section-head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.section-head__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: var(--bomaos-color-2);
  color: var(--bomaos-color-primary);
  font-size: 15px;
}

.detail-tip {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin-bottom: 16px;
  padding: 10px 12px;
  border-radius: 6px;
  background: var(--bomaos-surface-soft);
  color: var(--bomaos-text-color-2);
  font-size: 12.5px;
  line-height: 1.6;

  .anticon {
    margin-top: 2px;
    color: var(--bomaos-color-primary);
  }
}

.product-detail-card {
  :deep(.markdown-body) {
    color: var(--bomaos-text-color);
    font-size: 15px;
    line-height: 1.9;
    word-break: break-word;

    p {
      margin: 12px 0;
    }

    h1,
    h2,
    h3,
    h4,
    h5,
    h6 {
      color: var(--bomaos-color-dark);
    }

    h2 {
      margin: 28px 0 14px;
      font-size: 19px;
      line-height: 1.5;
    }

    h3 {
      margin: 22px 0 12px;
      font-size: 16px;
    }

    img {
      display: block;
      max-width: 100%;
      margin: 16px auto;
      border-radius: 8px;
    }

    blockquote {
      margin: 16px 0;
    }

    :not(pre) > code {
      padding: 2px 6px;
      border-radius: 4px;
      background: var(--bomaos-color-2);
      color: var(--bomaos-color-primary-text);
    }
  }
}

.nav-item {
  position: relative;
  display: flex;
  align-items: center;
  padding: 10px 20px;
  color: var(--bomaos-color-dark);
  border-bottom: var(--bomaos-border-color);
  cursor: pointer;

  &:nth-last-child(1) {
    border-bottom: 0 solid transparent;
  }

  &:hover {
    background-color: #f5f5f561;
  }

  &.active {
    background-color: #f5f5f561;
    color: var(--bomaos-color-primary); /* 激活项的样式 */

    &:before {
      transition: top 0.3s ease-in-out;
      position: absolute;
      left: 1px;
      top: 50%;
      transform: translate(-50%, -50%);
      height: 50%;
      border-inline-start: 3px solid var(--bomaos-color-primary);
      border-radius: 999px;
      content: " ";
    }
  }

  &.disabled {
    pointer-events: none; /* 禁止点击 */
  }

  .cover {
    width: 25px;
    display: flex;
    align-items: center;
  }

  .nav-cell__title {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
  }
}

:deep(.n-card__action) {
  padding: 15px 20px !important;
  .footer-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;

    .money {
      font-size: 15px;
      color: var(--red-bg);
      line-height: 45px;
      font-weight: 600;

      .small {
        margin-right: 3px;
      }
    }
  }
}

.hot-wrapper {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  margin-right: 20px;
  border-radius: 999px;
  background: var(--bomaos-color-2);
  color: var(--bomaos-color-primary-text);
  font-size: 12px;
}


/* 深色主题下分类/价格项：去掉浅灰选中底，改为品牌色薄底 + 提亮文字 */
html.van-theme-dark .nav-item {
  &:hover {
    background-color: rgba(255, 255, 255, 0.06);
  }

  &.active {
    background-color: rgba(64, 158, 255, 0.18);
    background-color: color-mix(in srgb, var(--bomaos-color-primary) 18%, transparent);
    color: #f7b1b1;
    color: color-mix(in srgb, var(--bomaos-color-primary) 60%, #ffffff);
  }
}

.sku-specs {
  margin-top: 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.sku-spec-label {
  margin-bottom: 8px;
  font-size: 14px;
  color: var(--bomaos-text-color-2, #707070);
}

.sku-spec-values {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.sku-spec-value {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  font-size: 14px;
  line-height: 1.2;
  color: var(--bomaos-text-color-3, #414141);
  cursor: pointer;
  background: var(--bomaos-background-color, #fff);
  border: 1px solid var(--bomaos-gray-4, #dfdfdf);
  border-radius: 6px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
  transition: all 0.15s ease;

  img {
    width: 22px;
    height: 22px;
    object-fit: cover;
    border-radius: 3px;
  }

  &:hover:not(.disabled) {
    border-color: var(--bomaos-color-primary);
    color: var(--bomaos-color-primary);
  }

  &.active {
    color: var(--bomaos-color-primary);
    background: var(--bomaos-color-2, rgba(64, 158, 255, 0.05));
    border-color: var(--bomaos-color-primary);
    box-shadow: 0 0 0 1px var(--bomaos-color-primary-border, rgba(64, 158, 255, 0.42));
  }

  &.disabled {
    color: var(--bomaos-text-color-2, #999);
    background: var(--bomaos-surface-soft, #fafafa);
    border-color: var(--bomaos-gray-3, #f0f0f0);
    cursor: not-allowed;
    opacity: 0.55;
    text-decoration: line-through;
  }
}

:deep(.n-tabs .n-tabs-bar) {
  height: 4px;
  bottom: 8px !important;
  border-radius: 4px !important;
}

:deep(.n-tabs .n-tabs-tab-pad) {
  width: 20px;
}
</style>