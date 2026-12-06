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
import {formatAmount, getShippingTypeName, getShippingTypeTagType, parseIdList} from "~/utils/common-util";
import {
  CommentOutlined,
  CustomerServiceOutlined,
  InfoCircleOutlined,
  ReadOutlined,
  SafetyCertificateOutlined,
  ThunderboltOutlined
} from "@ant-design/icons-vue";
import {useSettingStore} from "~/store/useSettingStore";
import type {StoreSetting} from "~/api/settings/store-setting/model";
import {useMemberStore} from "~/store/useMemberStore";
import {Vue3Lottie} from "vue3-lottie";

const token = useCookie("token");
const requestURL = useRequestURL();
const route = useRoute();

const settingStore = useSettingStore();
const setting = settingStore.setting || ({} as StoreSetting);
const productReviewEnabled = computed(
    () => Number(settingStore.setting?.enableProductReview ?? 1) === 1
);
const { $isMobile, $isDesktop, $isTablet } = useNuxtApp();
const memberStore = useMemberStore();
if (token.value) {
  memberStore.fetchMemberInfo();
}

const { info } = storeToRefs(useMemberStore());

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
  },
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
 * 评论首页数据由父组件 SSR 获取，评论组件只负责后续加载更多。
 */
const {data: productReviewSummary} = await useAsyncData(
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
    return Math.min(Number(product.value.unusedCount ?? 0), Number(product.value.minPurchaseQuantity ?? 1));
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
  if (!e.target.checked) {
    form.agreement = e.target.checked;
    return
  }
  agreementChecked.value = e.target.checked;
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
    showNotify({ type: 'danger', message: '请先同意本站售后协议！' });
    return;
  }
  if (!form.paymentType) {
    submitLoading.value = false;
    showNotify({ type: 'primary', message: '请选择支付方式！' });
    return;
  }
  if (isPhysical.value &&
      (!form.receiverName?.trim() || !form.receiverPhone?.trim() || !form.receiverAddress?.trim())) {
    submitLoading.value = false;
    showNotify({ type: 'warning', message: '请填写完整的收货信息！' });
    return;
  }
  if (!formRef.value) {
    submitLoading.value = false;
    message.error('表单尚未加载完成，请刷新页面后重试');
    return;
  }
  formRef.value.validate((errors) => {
    if (!errors) {
      showLoadingToast({
        duration: 0,
        forbidClick: true,
        message: '正在创建订单...',
      });
      createOrder(form).then((d) => {
        closeToast();
        submitLoading.value = false;
        switch (d.paymentType) {
          case 'balance':
            showNotify({ type: 'success', message: '使用金额支付成功！' });
            setTimeout(() => {
              navigateTo('/user/orders')
            }, 1500);
            break;
          default:
            showNotify({ type: 'success', message: '订单创建完成、正在前往支付' });
            setTimeout(() => {
              showSubmitDialog.value = true;
              paymentResult.value = d;
            }, 1000);
            break;
        }
      }).catch((error) => {
        closeToast();
        submitLoading.value = false;
        showNotify({ type: 'warning', message: error.message });
      }).finally(() => {
      })
    } else {
      submitLoading.value = false;
    }
  })
}

const targetSection = ref(null); // 创建 ref 引用目标金额素

const scrollToSection = () => {
  // 使用 ref 获取目标金额素并滚动到它
  if (targetSection.value) {
    targetSection.value.scrollIntoView({
      behavior: 'smooth',  // 平滑滚动
      block: 'start'       // 滚动到金额素的顶部
    });
  }
};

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
  <div>
    <div v-if="product && product.status === 1" class="container" style="min-height: calc(100vh - 431px); margin: 15px">
      <n-card
          :bordered="false"
          :segmented="{
                  content: true,
                  footer: 'soft'
                }"
          style="height: 100%"
          :header-style="{padding: '0px', fontSize: 'inherit'}"
          :content-style="{padding: '20px'}"
      >
        <template #header>
          <div class="m-product-hero">
            <div class="m-product-cover">
              <n-image
                  width="100%"
                  height="240"
                  :src="displayImage"
                  :alt="product.name"
                  object-fit="contain"
                  class="m-product-cover__image"
              />
            </div>
            <div class="m-product-body">
              <div class="m-product-tags">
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
              <h1 class="m-product-name">{{ product.name }}</h1>
              <p class="m-product-desc">
                <n-ellipsis :line-clamp="2" :tooltip="false">
                  {{ product.description }}
                </n-ellipsis>
              </p>
              <div class="m-product-price-row">
                <div class="m-product-price">
                  <span>¥</span>{{ unitPrice.toFixed(2) }}
                </div>
                <div class="m-product-stats">
                  <span><strong>{{ stockDisplay }}</strong> 库存</span>
                  <span v-if="salesVolume > 0"><strong>{{ salesVolume }}</strong> 已售</span>
                  <span><strong>{{ minBuy ?? 1 }}</strong> 起购</span>
                </div>
              </div>
              <div class="m-product-trust">
                <span v-if="shippingName !== '未知'">
                  <thunderbolt-outlined />
                  {{ shippingName }}
                </span>
                <span>
                  <safety-certificate-outlined />
                  售后保障
                </span>
                <span>
                  <customer-service-outlined />
                  人工客服
                </span>
              </div>
            </div>
          </div>
        </template>
        <template v-if="hasSpecs">
          <template v-if="category">
            <!-- 未开启商品规格的批发价格 -->
            <div v-if="category.wholesaleEnabled === 1 && !product.resellerSite">
              <n-alert :show-icon="false" style="margin-bottom: 15px">
                <template v-for="(item, index) in processPriceConfig(category?.wholesaleConfig as string)" :key="index">
                  购买{{ item[0] }}个以上，每个 {{ item[1].toFixed(2) }} 元。
                </template>
              </n-alert>
            </div>
          </template>
        </template>
        <template v-else-if="!hasSpecs && product.wholesaleEnabled === 1 && !product.resellerSite">
          <n-alert :show-icon="false" style="margin-bottom: 15px">
            <template v-for="(item, index) in processPriceConfig(product.wholesaleConfig as string)" :key="index">
              购买{{ item[0] }}个以上，每个 {{ item[1].toFixed(2) }} 元。
            </template>
          </n-alert>
        </template>
        <div class="m-purchase-head">
          <div class="m-purchase-head__main">
            <div class="m-purchase-head__title">购买商品</div>
            <div class="m-purchase-head__desc">选择数量与支付方式后提交订单</div>
          </div>
        </div>
        <n-form
            ref="formRef"
            :model="form"
            :rules="rules"
            size="large"
        >
          <n-form-item v-if="hasSpecs" label="选择规格">
            <div class="sku-spec-groups">
              <div v-for="group in specGroups" :key="group.groupId" class="sku-spec-group">
                <div class="sku-spec-label">{{ group.name }}</div>
                <n-row :gutter="[12, 12]">
                  <n-col :span="8" v-for="value in group.values" :key="value.valueId">
                    <common-check-item
                        :checked="isValueSelected(group.groupId, value.valueId)"
                        :disabled="isValueDisabled(group.groupId, value.valueId)"
                        :on-toggle="() => onSelectSpecValue(group.groupId, value.valueId)"
                        style="padding: 8px 10px;"
                    >
                      <div style="display: flex; align-items: center; justify-content: center; gap: 6px;">
                        <n-image
                            v-if="value.image"
                            width="20"
                            height="20"
                            object-fit="contain"
                            :src="value.image"
                            :alt="value.value"
                            :preview-disabled="true"
                        />
                        <span style="font-size: 15px">{{ value.value }}</span>
                      </div>
                    </common-check-item>
                  </n-col>
                </n-row>
              </div>
            </div>
          </n-form-item>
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
            >
              <n-input v-model:value="form.dynamicFields![item[0]]" :placeholder="`请输入${item[1]}`" clearable/>
            </n-form-item>
          </template>
          <n-form-item
              v-if="!product.resellerSite"
              label="折扣代码"
              path="couponCode"
          >
            <n-input v-model:value="form.couponCode" placeholder="请输入折扣代码" />
          </n-form-item>
          <n-form-item
              label="商品数量"
              path="number"
          >
            <n-input-number
                v-model:value="form.number"
                placeholder="请输入商品数量"
                :default-value="!hasSpecs ? (product.minPurchaseQuantity as number) : (category?.minPurchaseQuantity as number)"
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
              style="margin-bottom: 15px"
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
                    <span style="margin-left: 8px; font-size: 17px">{{ payment.driver !== 'balance' ? payment.name : token ? (payment.name + ' (' + formatAmount(info?.balance) + '金额)') : payment.name }}</span>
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
      <n-card
          class="mobile-detail-card"
          :bordered="false"
          :segmented="{
                  content: true,
                  footer: 'soft'
                }"
          style="height: 100%; margin-top: 15px"
          :header-style="{padding: '0px', fontSize: 'inherit'}"
          :content-style="{padding: '20px', minHeight: '410px'}"
      >
        <template #header>
          <div class="m-section-head">
            <div class="m-section-head__title">
              <span class="m-section-head__icon">
                <read-outlined />
              </span>
              <h2 class="section-title">商品详情</h2>
            </div>
            <span class="m-section-head__hint">请详细阅读</span>
          </div>
        </template>
        <div class="detail-tip">
          <info-circle-outlined />
          <span>下单前请仔细阅读商品说明，购买即视为认可商品描述。</span>
        </div>
        <common-view-md :content="product.details as string" demote-h1 />
      </n-card>
      <n-card
          v-if="productReviewEnabled"
          class="mobile-detail-card"
          :bordered="false"
          :segmented="{
                  content: true,
                  footer: 'soft'
                }"
          style="height: 100%; margin-top: 15px"
          :header-style="{padding: '0px', fontSize: 'inherit'}"
          :content-style="{padding: '20px'}"
      >
        <template #header>
          <div class="m-section-head">
            <div class="m-section-head__title">
              <span class="m-section-head__icon">
                <comment-outlined />
              </span>
              <h2 class="section-title">用户评论</h2>
            </div>
          </div>
        </template>
        <common-product-reviews
            :product-id="product.productId"
            :initial-summary="productReviewSummary"
            compact
        />
      </n-card>
      <common-product-recommendations
          v-if="product.productId"
          :product-id="product.productId"
          :classify-id="product.classifyId"
          compact
          style="margin-top: 15px"
      />
      <mobile-product-submit-dialog
          v-model:visible="showSubmitDialog"
          :payment-result="paymentResult"
          :product="product"
          :category="category"
      />
    </div>
    <div v-else class="container" style=" margin: 15px">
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
    <mobile-product-placard-dialog v-model:visible="showPlacardDialog" :product="product" @done="acknowledgePlacard"/>
    <mobile-product-agreement-dialog v-model:visible="showChecked" :checked="agreementChecked" @done="onAgreeAgreement"/>
  </div>
</template>

<style scoped lang="less">
:deep(.ant-card-head-title) {
  white-space: normal;
}

.section-title {
  margin: 0;
  font-size: 18px;
  font-weight: 500;
  line-height: 1.5;
}

/* 商品头部 */
.m-product-hero {
  background: var(--bomaos-background-color);
}

.m-product-cover {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
  background:
    radial-gradient(
      120% 100% at 100% 0%,
      var(--bomaos-color-2) 0%,
      transparent 60%
    ),
    var(--bomaos-gray-1);

  :deep(.n-image) {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 240px;
  }

  :deep(.n-image img) {
    max-width: 100%;
    max-height: 240px;
    border-radius: 8px;
    object-fit: contain;
  }
}

.m-product-body {
  padding: 14px 16px 16px;
}

.m-product-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 8px;
}

.m-product-name {
  margin: 0;
  color: var(--bomaos-color-dark);
  font-size: 20px;
  font-weight: 700;
  line-height: 1.45;
  word-break: break-word;
}

.m-product-desc {
  margin: 6px 0 0;
  color: var(--bomaos-text-color-2);
  font-size: 13px;
  line-height: 1.6;
}

.m-product-price-row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
  margin-top: 12px;
}

.m-product-price {
  color: #d03050;
  font-size: 28px;
  font-weight: 700;
  line-height: 1;
  font-variant-numeric: tabular-nums;

  span {
    margin-right: 1px;
    font-size: 15px;
  }
}

.m-product-stats {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 14px;
  color: var(--bomaos-text-color-2);
  font-size: 12px;

  strong {
    color: var(--bomaos-color-dark);
    font-size: 14px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
}

.m-product-trust {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 12px;

  span {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 4px 9px;
    border-radius: 999px;
    background: var(--bomaos-color-2);
    color: var(--bomaos-color-primary);
    font-size: 11px;
  }

  .anticon {
    font-size: 11px;
  }
}

/* 购买区 */
.m-purchase-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 14px;
  padding-bottom: 12px;
  border-bottom: var(--bomaos-border-color);
}

.m-purchase-head__title {
  color: var(--bomaos-color-dark);
  font-size: 15px;
  font-weight: 600;
}

.m-purchase-head__desc {
  margin-top: 2px;
  color: var(--bomaos-text-color-2);
  font-size: 11px;
}

/* 详情区 */
.m-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 15px;
}

.m-section-head__title {
  display: flex;
  align-items: center;
  gap: 8px;
}

.m-section-head__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 8px;
  background: var(--bomaos-color-2);
  color: var(--bomaos-color-primary);
  font-size: 14px;
}

.m-section-head__hint {
  color: var(--bomaos-text-color-2);
  font-size: 12px;
}

.detail-tip {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin-bottom: 14px;
  padding: 10px 12px;
  border-radius: 6px;
  background: var(--bomaos-surface-soft);
  color: var(--bomaos-text-color-2);
  font-size: 12px;
  line-height: 1.6;

  .anticon {
    margin-top: 2px;
    color: var(--bomaos-color-primary);
  }
}

.mobile-detail-card {
  :deep(.markdown-body) {
    color: var(--bomaos-text-color);
    font-size: 15px;
    line-height: 1.85;
    word-break: break-word;

    p {
      margin: 10px 0;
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
      margin: 24px 0 12px;
      font-size: 18px;
      line-height: 1.5;
    }

    h3 {
      margin: 20px 0 10px;
      font-size: 16px;
    }

    img {
      display: block;
      max-width: 100%;
      margin: 14px auto;
      border-radius: 8px;
    }

    blockquote {
      margin: 14px 0;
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

  &:nth-last-child(1) {
    border-bottom: 0px solid transparent;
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
      color: #d03050;
      line-height: 45px;
      font-weight: 600;

      .small {
        margin-right: 3px;
      }
    }
  }
}

.latest-activity-card__badge {
  position: absolute;
  right: -3.5px;
  top: -4px;
  height: 26px;
  background: linear-gradient(to right, rgb(255 59 59) 0%, rgba(255, 103, 128, 0.88) 100%);
  border-radius: 0 5px 0 5px;
  font-weight: 500;
  font-size: 12px;
  color: var(--bomaos-white);
  text-align: center;
  box-sizing: border-box;
  padding: 4px 10px;
  display: flex;
  align-items: center;
  z-index: 2;

  &:before {
    content: "";
    width: 14px;
    height: 26px;
    position: absolute;
    background-size: auto 100%;
    top: 0;
    left: -8px;
    background-image: url(https://cloudcache.tencent-cloud.cn/qcloud/ui/activity-v2/build/LatestActivity/images/badge-corner.svg);
  }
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

.sku-spec-groups {
  display: flex;
  flex-direction: column;
  gap: 14px;
  width: 100%;
}

.sku-spec-label {
  margin-bottom: 8px;
  font-size: 13px;
  color: var(--van-text-color-2);
}

.sku-spec-group {
  width: 100%;
}
</style>
