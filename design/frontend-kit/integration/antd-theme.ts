// Тема Ant Design v5 под бренд Azercell.
// app/providers.tsx:  <ConfigProvider theme={zengimTheme}> ... </ConfigProvider>
import type { ThemeConfig } from 'antd';

export const zengimTheme: ThemeConfig = {
  token: {
    colorPrimary: '#5C2483',
    colorInfo: '#00B0DB',
    colorSuccess: '#BCCF00',
    colorWarning: '#EBBD00',
    colorError: '#EA5B0C',
    colorText: '#2B2233',
    colorTextSecondary: '#55525C',
    colorTextTertiary: '#6B6573',
    colorBorder: '#DED3E6',
    colorBorderSecondary: '#E2DDE8',
    colorBgLayout: '#EDEDED',
    colorBgContainer: '#FFFFFF',
    colorLink: '#5C2483',
    colorLinkHover: '#7C6EB0',
    fontFamily: 'var(--font-text), Inter, system-ui, sans-serif',
    fontSize: 15,
    borderRadius: 8,
    borderRadiusLG: 12,
    controlHeight: 48,
    controlOutline: 'rgba(0,176,219,.35)',
  },
  components: {
    Layout: {
      headerBg: '#FFFFFF',
      headerHeight: 76,
      headerPadding: '14px 40px',
      bodyBg: '#EDEDED',
      siderBg: '#FFFFFF',
      footerBg: '#FFFFFF',
      footerPadding: '40px 40px 28px',
    },
    Menu: {
      itemHeight: 48,
      itemBorderRadius: 8,
      itemColor: '#3D3546',
      itemHoverBg: '#F7F5F9',
      itemSelectedBg: '#EFE9F3',
      itemSelectedColor: '#5C2483',
      subMenuItemBg: 'transparent',
      iconSize: 24,
      iconMarginInlineEnd: 14,
    },
    Input: {
      activeBorderColor: '#5C2483',
      hoverBorderColor: '#7C6EB0',
      colorBgContainer: '#F7F5F9',
    },
    Button: {
      primaryColor: '#3A1458',          // текст на зелёной CTA
      fontWeight: 800,
    },
    Carousel: { dotWidth: 12, dotActiveWidth: 24, dotHeight: 4 },
  },
};
