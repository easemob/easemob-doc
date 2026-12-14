# 体验 Demo

环信提供 Android、iOS、Web、Flutter 和 React Native 平台的 Demo。

## 各端原生开发 Demo

<el-row gutter="12" :style="{ rowGap: '12px' }">
    <el-col
      :span="12"
      :md="8"
      :xl="6"
      :lg="6"
    >
     <DemoCard icon="https://main.qcloudimg.com/raw/b0211b0870806899009a17a4216ea65c.svg" title="Android" qrcode="/images/demo/android_ios.png" actionText="跑通 Android Demo" actionLink="https://github.com/easemob/easemob-demo-android" />
    </el-col><el-col
      :span="12"
      :md="8"
      :xl="6"
      :lg="6"
    >
     <DemoCard icon="/sdk/iOS.svg" title="iOS" qrcode="/images/demo/android_ios.png" actionText="跑通 iOS Demo" actionLink="https://github.com/easemob/easemob-demo-ios" />
    </el-col><el-col
      :span="12"
      :md="8"
      :xl="6"
      :lg="6"
    >
   <DemoCard title="Web (Vue 3)" icon="/sdk/vue.svg"  actionText="跑通 Demo"   actionLink="https://github.com/easemob/webim-vue-demo/tree/demo-vue3" >
  <template #action>
    <button class="custom-button">
    <a href="https://webim-vue3.easemob.com/login">在线体验</a>
    </button>
  </template>
</DemoCard>
</el-col><el-col
      :span="12"
      :md="8"
      :xl="6"
      :lg="6"
    >
   <DemoCard title="React" icon="/sdk/react.svg"  actionText="跑通 Demo" actionLink="https://github.com/easemob/easemob-demo-react/tree/dev_4.0">
  <template #action>
    <button class="custom-button">
    <a href="https://webim-h5.easemob.com/login">在线体验</a>
    </button>
  </template>
  </DemoCard>
  </el-col></el-row>


| 客户端           | Demo   |
| :------------- | :----- | 
| Android | Kotlin Demo，v4.6.0 及以上： <br/> - 查看 [GitHub Demo 源码地址](https://github.com/easemob/easemob-demo-android)<br/> - 查看 [Gitee Demo 源码地址](https://gitee.com/easemob-code/easemob-demo-android ) | 
| iOS   | Swift Demo，v4.6.0 及以上：<br/> - 查看 [GitHub Demo 源码地址](https://github.com/easemob/easemob-demo-ios)<br/> - 查看 [Gitee Demo 源码地址](https://gitee.com/easemob-code/easemob-demo-ios)  |
| Web Vue | Vue 3 Demo：<br/> - 可查看 [Demo 文档](/document/web/demo_vue.html) |
| Web React | <br/> - 查看 [GitHub Demo 源码地址](https://github.com/easemob/easemob-demo-react/tree/dev_4.0)<br/> - 查看 [Gitee Demo 源码地址](https://gitee.com/easemob-code/easemob-demo-react/tree/dev_4.0) | 


## Uni-app Demo

<el-row class="demo-qrcode-row" gutter="12" :style="{ rowGap: '12px' }">
    <el-col
      :span="12"
      :xs="24"
      :md="12"
      :xl="6"
      :lg="6"
    >
     <DemoCard className="demo-icon--h5" icon="/sdk/web.svg" title="H5" qrcode="/images/demo/uniappx_h5.png" :qrcodeSize="140" actionTarget="_blank" actionText="在浏览器中打开" actionLink="https://uniapp-h5.easemob.com/" />
    </el-col>
    <el-col
      :span="12"
      :xs="24"
      :md="12"
      :xl="6"
      :lg="6"
    >
     <DemoCard className="demo-icon--android" icon="/sdk/android.svg" title="Android" qrcode="/images/demo/uniappx_android.png" :qrcodeSize="140" actionTarget="_blank" actionText="下载 Android Demo" actionLink="https://downloadsdk.easesdk.com/uniappx_android/uniappx_android_1.0.7.apk" />
    </el-col>
    <el-col
      :span="12"
      :xs="24"
      :md="12"
      :xl="6"
      :lg="6"
    >
     <DemoCard className="demo-icon--ios" icon="/sdk/iOS.svg" title="iOS" qrcode="/images/demo/uniappx_ios.png" :qrcodeSize="140" actionTarget="_blank" actionText="通过 TestFlight 安装" actionLink="https://testflight.apple.com/join/xbs88Ua3" />
    </el-col>
    <el-col
      :span="12"
      :xs="24"
      :md="12"
      :xl="6"
      :lg="6"
    >
     <DemoCard className="demo-icon--harmonyos" icon="/sdk/harmonyos.svg" title="HarmonyOS" qrcode="/images/demo/uniappx_harmony.png" :qrcodeSize="140" actionTarget="_blank" actionText="通过应用市场安装" actionLink="https://appgallery.huawei.com/link/invite-test-wap?taskId=e21927e4cfe1e67da3e3a467ecca21fe&invitationCode=66MkmFmPOag" />
    </el-col>
</el-row>

## 微信小程序

<el-row gutter="12" :style="{ rowGap: '12px' }">
    <el-col
      :span="12"
      :md="8"
      :xl="6"
      :lg="6"
    >
     <DemoCard icon="/sdk/applet.svg" title="微信小程序" qrcode="/images/applet/applet-demo.png" actionText="跑通 Demo" actionLink="https://github.com/easemob/webim-weixin-xcx" />
    </el-col>
</el-row>

## Flutter Demo

<el-row gutter="12" :style="{ rowGap: '12px' }">
    <el-col
      :span="12"
      :md="8"
      :xl="6"
      :lg="6"
    >
     <DemoCard icon="/sdk/android.svg" title="Android" qrcode="/images/demo/flutter_android.png" actionText="跑通 Demo" actionLink="https://github.com/easemob/easemob-demo-flutter" />
    </el-col>
  <el-col
      :span="12"
      :md="8"
      :xl="6"
      :lg="6"
    >
     <DemoCard icon="/sdk/iOS.svg" title="iOS" qrcode="/images/demo/flutter_ios.png" actionText="跑通 Demo" actionLink="https://github.com/easemob/easemob-demo-flutter" />
    </el-col> 
</el-row>

## React Native Demo

<el-row gutter="12" :style="{ rowGap: '12px' }">
    <el-col
      :span="12"
      :md="8"
      :xl="6"
      :lg="6"
    >
     <DemoCard icon="/sdk/android.svg" title="Android" qrcode="/images/demo/rn_android.png" actionText="跑通 Demo" actionLink="https://github.com/easemob/easemob-uikit-reactnative" />
    </el-col><el-col
      :span="12"
      :md="8"
      :xl="6"
      :lg="6"
    >
     <DemoCard icon="/sdk/iOS.svg" title="iOS" qrcode="/images/demo/rn_ios.png" actionText="跑通 Demo" actionLink="https://github.com/easemob/easemob-uikit-reactnative" />
    </el-col>
</el-row>    
