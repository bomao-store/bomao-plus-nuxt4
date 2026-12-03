<script setup lang="ts">

</script>

<template>
  <n-card
      :bordered="false"
      :segmented="{
          content: true,
                footer: 'soft'
              }"
      :header-style="{padding: '0px', fontSize: 'inherit'}"
      :content-style="{padding: '15px'}"
  >
    <template #header>
      <div class="bomaos-order-header">
        <div style="height: 50px; width: 50px;">
          <a-skeleton-avatar active :size="50" shape="square" />
        </div>
        <div class="title" style="width: 100%;">
          <p class="g-name">
            <n-skeleton text :repeat="1" style="height: 22px;"/>
          </p>
          <div class="number" style="margin-top: 5px">
            <n-skeleton text :repeat="1" />
          </div>
          <div class="number" style="margin-top: 5px">
            <n-skeleton text :repeat="1" />
          </div>
          <div class="van-cell__label" style="margin-top: 8px">
            <n-space :size="0" style="align-items: flex-end;">
              <div class="action">
                <n-skeleton text :repeat="1" round style="width: 62px; height: 22px;" />
              </div>
              <n-divider vertical />
              <div class="action">
                <n-skeleton text :repeat="1" style="width: 30px"/>
              </div>
            </n-space>
          </div>
        </div>
      </div>
    </template>
    <div class="bd">
      <dl style="position: relative; display: block; -webkit-box-flex: 1; -webkit-flex: 1; flex: 1;">
        <dt>
          <n-skeleton text :repeat="1" round style="width: 50px; height: 21px;"/>
        </dt>
        <dd>支付状态</dd>
      </dl>
      <dl class="dd-box" style="position: relative; display: block; -webkit-box-flex: 1; -webkit-flex: 1; flex: 1;">
        <dt>
          <n-skeleton text :repeat="1" round style="width: 50px; height: 21px;"/>
        </dt>
        <dd>付款方式</dd>
      </dl>
      <dl class="dd-box" style="position: relative; display: block; -webkit-box-flex: 1; -webkit-flex: 1; flex: 1;">
        <dt><n-skeleton text :repeat="1" round style="width: 50px; height: 21px;"/></dt>
        <dd>订单金额</dd>
      </dl>
    </div>
    <template #action>
      <div class="bomaos-row">
        <a-skeleton-button active size="default" shape="default" block />
      </div>
    </template>
  </n-card>
</template>

<style scoped lang="less">
.bomaos-order-header {
  display: flex;
  margin: 15px;

  .title {
    margin-left: 10px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;

    .g-name {
      font-size: 16px;
      line-height: 1.2;
      font-weight: 400;

    }

    .number {
      font-size: 13px;
      color: var(--bomaos-text-color-2);
      font-weight: 400;
    }

    .van-cell__label {
      margin-top: 0px;
      color: var(--bomaos-text-color-2);
      font-size: 12px;
      line-height: 18px;

      .action {
        font-size: 13px;
        display: flex;
        align-items: center;
      }
    }
  }
}

.bd {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-around;
  text-align: center;

  dt {
    font-size: 15px;
    color: var(--bomaos-text-color);
    font-family: Content-font, Roboto, sans-serif;
    font-weight: 600;
    margin-bottom: 5px;

    dd {
      font-size: 12px;
      color: var(--bomaos-gray-6);;
    }
  }

  dd {
    color: var(--bomaos-gray-6);;
  }

  .dd-box {
    &:after {
      content: " ";
      position: absolute;
      left: 0;
      top: 50%; /* 将 top 设置为 50%，使金额素移动到容器高度的一半 */
      width: 1px;
      height: 50%;
      border-left: 1px solid rgba(0, 0, 0, 0.1);
      color: rgba(0, 0, 0, 0.1);
      transform-origin: 0 0;
      transform: translateY(-50%) scaleX(0.5); /* 向上移动金额素自身高度的一半 */
    }
  }
}

:deep(.n-card__action) {
  padding: 15px !important;
}

.latest-activity-card__badge {
  position: absolute;
  right: -3.5px;
  top: -4px;
  height: 26px;
  border-radius: 0 5px 0 5px;
  font-weight: 500;
  font-size: 12px;
  color: var(--bomaos-white);
  text-align: center;
  box-sizing: border-box;
  padding: 4px 10px;
  display: flex;
  align-items: center;
}

.latest-activity-card__badge:before {
  content: "";
  width: 14px;
  height: 26px;
  position: absolute;
  background-size: auto 100%;
  top: 0;
  left: -8px;
}

.latest-activity-card__badge.error {
  background: linear-gradient(to right, rgb(255 59 59) 0%, rgba(255, 103, 128, 0.88) 100%);
}

.latest-activity-card__badge.success {
  background: linear-gradient(to right, #F56C6C 0%, rgba(245, 108, 108, 0.55) 100%);
}

.latest-activity-card__badge.error:before {
  background-image: url(/assets/images/user/badge-corner.svg);
}

.latest-activity-card__badge.success:before {
  background-image: url(/assets/images/user/badge-success.svg);
}
</style>