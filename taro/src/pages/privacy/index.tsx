import { View, Text, ScrollView } from '@tarojs/components';
import './index.css';

export default function PrivacyPage() {
  return (
    <ScrollView className="page legal-page" scrollY>
      <View className="legal-hero">
        <Text className="legal-title">隐私政策</Text>
        <Text className="legal-date">最后更新：2024 年 8 月</Text>
      </View>

      <View className="legal-body">
        <Text className="legal-section-title">一、信息收集</Text>
        <Text className="legal-text">
          当您使用排盘功能时，我们需要收集您的出生年月日时（农历/公历）以及性别信息，以生成紫微斗数命盘。这些信息仅用于计算命盘，不会用于其他目的。
        </Text>

        <Text className="legal-section-title">二、信息存储</Text>
        <Text className="legal-text">
          您的排盘记录会保存在本地设备中。如果您使用同步功能，数据会安全地存储在服务器上。我们采用行业标准的安全措施保护您的数据。
        </Text>

        <Text className="legal-section-title">三、信息使用</Text>
        <Text className="legal-text">
          我们收集的信息仅用于：提供紫微斗数排盘和分析服务；改善用户体验和优化应用性能；在您授权的情况下提供数据同步功能。我们不会将您的个人信息出售或分享给第三方。
        </Text>

        <Text className="legal-section-title">四、数据删除</Text>
        <Text className="legal-text">
          您可以随时在应用内删除您的排盘记录。如要删除账户和所有相关数据，请通过反馈渠道联系我们。
        </Text>

        <Text className="legal-section-title">五、第三方服务</Text>
        <Text className="legal-text">
          本应用可能使用微信小程序平台提供的云服务。这些服务提供商有各自的隐私政策。本应用不集成第三方广告 SDK 或分析 SDK。
        </Text>

        <Text className="legal-section-title">六、政策更新</Text>
        <Text className="legal-text">
          我们可能会不时更新此隐私政策。重大变更会通过应用内通知告知您。
        </Text>

        <Text className="legal-section-title">七、联系方式</Text>
        <Text className="legal-text">
          如对隐私政策有任何疑问，请通过微信小程序内的反馈渠道联系我们。
        </Text>
      </View>
    </ScrollView>
  );
}
