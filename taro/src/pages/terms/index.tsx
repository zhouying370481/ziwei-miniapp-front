import { View, Text, ScrollView } from '@tarojs/components';
import './index.css';

export default function TermsPage() {
  return (
    <ScrollView className="page legal-page" scrollY>
      <View className="legal-hero">
        <Text className="legal-title">服务条款</Text>
        <Text className="legal-date">最后更新：2024 年 8 月</Text>
      </View>

      <View className="legal-body">
        <Text className="legal-section-title">一、总则</Text>
        <Text className="legal-text">
          欢迎使用紫微斗数排盘工具（以下简称"本应用"）。本应用由个人开发者提供。使用本应用前，请仔细阅读以下服务条款。通过使用本应用，即表示您同意接受本条款的约束。
        </Text>

        <Text className="legal-section-title">二、服务说明</Text>
        <Text className="legal-text">
          本应用提供紫微斗数排盘、命理分析、天纪人纪地纪知识展示等功能。所有内容仅供个人学习、研究和娱乐参考，不构成任何专业建议。命理分析结果仅供参考，请勿作为实际决策依据。
        </Text>

        <Text className="legal-section-title">三、用户责任</Text>
        <Text className="legal-text">
          用户在使用本应用时应遵守法律法规，不得利用本应用从事违法违规活动。用户对其输入的个人信息（如出生日期）自行负责。我们建议用户不要在公共设备上保存敏感信息。
        </Text>

        <Text className="legal-section-title">四、知识产权</Text>
        <Text className="legal-text">
          本应用中的内容（包括但不限于文字、图形、代码、界面设计）受知识产权法律保护。未经许可，不得复制、修改、传播或用于商业用途。
        </Text>

        <Text className="legal-section-title">五、免责声明</Text>
        <Text className="legal-text">
          本应用按"现状"提供服务，不提供任何明示或暗示的保证。开发者不对因使用本应用而产生的任何直接或间接损失承担责任。命理分析由人工智能生成，不代表开发者观点。
        </Text>

        <Text className="legal-section-title">六、条款变更</Text>
        <Text className="legal-text">
          我们保留随时修改本条款的权利。修改后的条款一经发布即生效。继续使用本应用即表示您接受修改后的条款。
        </Text>

        <Text className="legal-section-title">七、联系我们</Text>
        <Text className="legal-text">
          如对服务条款有任何疑问，请通过微信小程序内的反馈渠道联系我们。
        </Text>
      </View>
    </ScrollView>
  );
}
