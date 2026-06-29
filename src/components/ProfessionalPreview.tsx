import React from 'react';
import { Avatar, Typography } from 'antd';
import UserOutlined from '@ant-design/icons/UserOutlined'
import PictureOutlined from '@ant-design/icons/PictureOutlined';
import QRCode from 'qrcode';

const { Text } = Typography;

interface TemplateConfig {
  id: string;
  name: string;
  style: 'modern' | 'classic' | 'minimal' | 'corporate';
  primaryColor: string;
  secondaryColor: string;
  textColor: string;
  backgroundColor: string;
  borderRadius: number;
  layout: 'vertical' | 'horizontal';
  orientation: 'portrait' | 'landscape';
  photoShape: 'rectangle' | 'circle';
  cardTitle: string;
}

interface IDCardData {
  studentName: string;
  studentId: string;
  class: string;
  gender?: string;
  photo: string;
  schoolName: string;
  schoolLogo: string;
  schoolId?: string;
  branchId?: string;
}

interface ProfessionalPreviewProps {
  cardData: IDCardData;
  templateConfig: TemplateConfig;
  showBack?: boolean;
  school?: any;
}

const ProfessionalPreview: React.FC<ProfessionalPreviewProps> = ({
  cardData,
  templateConfig,
  showBack = false,
  school
}) => {
  const [qrCodeUrl, setQrCodeUrl] = React.useState<string>('');

  React.useEffect(() => {
    const generateQR = async () => {
      try {
        // Ensure we have admission number - studentId should contain the admission_no
        const admissionNo = cardData.studentId || cardData.studentName || 'UNKNOWN';
        
        if (!admissionNo || admissionNo === 'UNKNOWN' || !cardData.studentId) {
          console.error('Student ID card: Missing admission number in QR code', {
            cardData,
            studentId: cardData.studentId,
            admissionNo
          });
        }
        
        // Generate minimized QR code with absolute minimum data for API scanning
        // API only requires admission_no - it looks up school_id and branch_id from database
        // Using single letter keys to minimize QR code size for low-end devices
        const qrData = JSON.stringify({
          t: 'st', // type: student_id (different from staff 's')
          admNo: cardData.studentId || admissionNo // admission_no - mapped to admNo in QR, will map to admission_no before API submit
        });
        
        console.log('Generated Student QR Code:', qrData);
        const url = await QRCode.toDataURL(qrData, {
          width: 240,
          margin: 1,
          color: {
            dark: templateConfig.textColor,
            light: '#FFFFFF'
          }
        });
        setQrCodeUrl(url);
      } catch (error) {
        console.error('QR Code generation failed:', error);
      }
    };
    generateQR();
  }, [cardData, templateConfig]);
  // If backgroundColor is default white, derive a light tint from primaryColor
  const getLightBackground = () => {
    if (templateConfig.backgroundColor !== '#ffffff') return templateConfig.backgroundColor;
    const hex = templateConfig.primaryColor.replace('#', '');
    if (hex.length !== 6) return templateConfig.backgroundColor;
    const r = parseInt(hex.substr(0, 2), 16);
    const g = parseInt(hex.substr(2, 2), 16);
    const b = parseInt(hex.substr(4, 2), 16);
    // Mix with white at 90% white, 10% primary
    const lr = Math.round(r * 0.1 + 255 * 0.9);
    const lg = Math.round(g * 0.1 + 255 * 0.9);
    const lb = Math.round(b * 0.1 + 255 * 0.9);
    return `rgb(${lr}, ${lg}, ${lb})`;
  };

  const cardStyle: React.CSSProperties = {
    width: templateConfig.orientation === 'landscape' ? '486px' : '306px',
    height: templateConfig.orientation === 'landscape' ? '306px' : '486px',
    backgroundColor: getLightBackground(),
    borderRadius: `${templateConfig.borderRadius}px`,
    padding: templateConfig.orientation === 'landscape' ? '4px 4px 8px 12px' : '4px 4px 8px 4px',
    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.15)',
    display: 'flex',
    flexDirection: templateConfig.layout === 'vertical' ? 'column' : 'row',
    position: 'relative',
    overflow: 'hidden',
    border: `2px solid ${templateConfig.primaryColor}`,
    margin: templateConfig.orientation === 'landscape' ? '0 0 0 8px' : 0,
  };

  const headerStyle: React.CSSProperties = {
    background: `linear-gradient(135deg, ${templateConfig.primaryColor}99, ${templateConfig.secondaryColor}99)`,
    padding: '8px 12px',
    borderRadius: `${templateConfig.borderRadius - 2}px`,
    marginBottom: '4px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  };

  const bodyStyle: React.CSSProperties = {
    display: 'flex',
    gap: templateConfig.orientation === 'landscape' ? '8px' : '6px',
    flex: 1,
    alignItems: 'flex-start',
    flexDirection: templateConfig.orientation === 'portrait' ? 'column' : 'row',
    position: 'relative',
    zIndex: 5
  };

  const photoStyle: React.CSSProperties = {
    width: templateConfig.orientation === 'landscape' ? '75px' : '90px',
    height: templateConfig.orientation === 'landscape' ? '100px' : '120px',
    borderRadius: templateConfig.photoShape === 'circle' ? '50%' : `${templateConfig.borderRadius / 2}px`,
    border: `2px solid ${templateConfig.primaryColor}`,
    overflow: 'hidden',
    flexShrink: 0,
    alignSelf: templateConfig.orientation === 'portrait' ? 'center' : 'flex-start',
    marginLeft: templateConfig.orientation === 'portrait' ? '0' : '8px',
  };

  const isPortrait = templateConfig.orientation === 'portrait';

  const infoStyle: React.CSSProperties = {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: isPortrait ? '2px' : '1px',
    color: templateConfig.textColor,
    alignItems: isPortrait ? 'center' : 'flex-start',
    textAlign: isPortrait ? 'center' : 'left',
    paddingLeft: isPortrait ? '0' : '8px',
    width: '100%',
  };

  // Function to determine if a color is light or dark
  const isLightColor = (color: string) => {
    const hex = color.replace('#', '');
    const r = parseInt(hex.substr(0, 2), 16);
    const g = parseInt(hex.substr(2, 2), 16);
    const b = parseInt(hex.substr(4, 2), 16);
    const brightness = ((r * 299) + (g * 587) + (b * 114)) / 1000;
    return brightness > 155;
  };

  const getHeaderTextColor = () => {
    // Return white or dark text based on whether the primary (header) color is light or dark
    return isLightColor(templateConfig.primaryColor) ? '#1a1a1a' : '#ffffff';
  };

  const getStyleVariations = () => {
    switch (templateConfig.style) {
      case 'modern':
        return {
          headerGradient: `linear-gradient(135deg, ${templateConfig.primaryColor}, ${templateConfig.secondaryColor})`,
          textShadow: 'none',
          borderStyle: 'solid',
        };
      case 'classic':
        return {
          headerGradient: `linear-gradient(135deg, ${templateConfig.primaryColor}ee, ${templateConfig.primaryColor}bb)`,
          textShadow: 'none',
          borderStyle: 'solid',
        };
      case 'minimal':
        return {
          headerGradient: `linear-gradient(90deg, ${templateConfig.primaryColor}20, ${templateConfig.primaryColor}40)`,
          textShadow: 'none',
          borderStyle: 'dashed',
        };
      case 'corporate':
        return {
          headerGradient: `linear-gradient(180deg, ${templateConfig.primaryColor}, ${templateConfig.primaryColor}dd)`,
          textShadow: '1px 1px 1px rgba(0,0,0,0.2)',
          borderStyle: 'double',
        };
      default:
        return {
          headerGradient: templateConfig.primaryColor,
          textShadow: 'none',
          borderStyle: 'solid',
        };
    }
  };

  const styleVariations = getStyleVariations();

  return (
    <div style={cardStyle}>
      {showBack ? (
        // Back Side
        <>
          <div style={{
            ...headerStyle,
            background: styleVariations.headerGradient,
            borderStyle: styleVariations.borderStyle,
          }}>
            <Text strong style={{ 
              color: getHeaderTextColor(), 
              fontSize: '16px', 
              textAlign: 'center',
              textShadow: styleVariations.textShadow,
              flex: 1
            }}>
              {templateConfig.cardTitle || 'STUDENT ID CARD'}
            </Text>
          </div>

          <div style={{ 
            flex: 1, 
            display: 'flex', 
            flexDirection: 'row',
            padding: '8px 12px',
            gap: '8px',
            position: 'relative',
            zIndex: 5
          }}>
            {/* 2/3 left: info */}
            <div style={{ flex: 2, display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div>
                <Text style={{ fontSize: '11px', color: templateConfig.primaryColor, fontWeight: 'bold' }}>Emergency Contact</Text>
                <div><Text style={{ fontSize: '11px', color: templateConfig.textColor }}>Contact School Office</Text></div>
              </div>
              <div>
                <Text style={{ fontSize: '11px', color: templateConfig.primaryColor, fontWeight: 'bold' }}>Address</Text>
                <div><Text style={{ fontSize: '10px', color: templateConfig.textColor }}>{school?.address || 'School Address'}</Text></div>
              </div>
              <div>
                <Text style={{ fontSize: '11px', color: templateConfig.primaryColor, fontWeight: 'bold' }}>Valid Until</Text>
                <div><Text style={{ fontSize: '11px', color: templateConfig.textColor }}>{new Date().getFullYear() + 1} Academic Year</Text></div>
              </div>
              <div>
                <Text style={{ fontSize: '11px', color: templateConfig.primaryColor, fontWeight: 'bold' }}>Instructions</Text>
                <div>
                  <Text style={{ fontSize: '10px', color: templateConfig.textColor }}>
                    • This card must be carried at all times{'\n'}
                    • Report loss immediately to office{'\n'}
                    • Non-transferable
                  </Text>
                </div>
              </div>
            </div>

            {/* 1/3 right: QR */}
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {qrCodeUrl && (
                <img src={qrCodeUrl} alt="QR Code" style={{ width: '120px', height: '120px', border: `1px solid ${templateConfig.primaryColor}`, borderRadius: '4px' }} />
              )}
            </div>
          </div>

          <div style={{
            paddingTop: '12px',
            paddingBottom: '6px',
            marginBottom: '-4px',
            borderTop: `1px solid ${templateConfig.primaryColor}40`,
            textAlign: 'center',
          }}>
            <Text style={{ fontSize: '10px', color: templateConfig.primaryColor }}>
              If found, please return to school office
            </Text>
          </div>
        </>
      ) : (
        // Front Side (existing code)
        <>
          <div style={{
            ...headerStyle,
            background: styleVariations.headerGradient,
            borderStyle: styleVariations.borderStyle,
          }}>
            <Avatar 
              src={cardData.schoolLogo} 
              icon={<PictureOutlined />} 
              size={48}
              style={{ border: '2px solid white' }}
            />
            <Text 
              strong 
              style={{ 
                color: getHeaderTextColor(), 
                fontSize: (cardData.schoolName || 'Elite Core School').length > 25 ? '12px' : 
                          (cardData.schoolName || 'Elite Core School').length > 20 ? '14px' : '16px',
                textAlign: 'center',
                textShadow: '1px 1px 2px rgba(0,0,0,0.3)',
                flex: 1,
                margin: '0 4px',
                wordBreak: 'break-word',
                whiteSpace: 'normal',
              }}
            >
              {cardData.schoolName || 'Elite Core School'}
            </Text>
          </div>

          <div style={bodyStyle}>
            <div style={photoStyle}>
              {cardData.photo ? (
                <img 
                  src={cardData.photo} 
                  alt="Student" 
                  style={{ 
                    width: '100%', 
                    height: '100%', 
                    objectFit: 'cover' 
                  }} 
                />
              ) : (
                <div style={{
                  width: '100%',
                  height: '100%',
                  background: 'transparent',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <UserOutlined style={{ fontSize: '24px', color: templateConfig.primaryColor }} />
                </div>
              )}
            </div>

            <div style={infoStyle}>
              <div style={{ marginBottom: isPortrait ? '1px' : '0px', width: '100%' }}>
                <Text style={{ 
                  fontSize: '12px', 
                  color: templateConfig.primaryColor, 
                  fontWeight: 'bold',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  Student Name
                </Text>
                <div>
                  <Text style={{ 
                    fontSize: '16px', 
                    fontWeight: 'bold', 
                    color: templateConfig.textColor,
                    textShadow: styleVariations.textShadow
                  }}>
                    {cardData.studentName || 'Student Name'}
                  </Text>
                </div>
              </div>

              <div style={{ marginBottom: isPortrait ? '1px' : '0px', width: '100%' }}>
                <Text style={{ 
                  fontSize: '12px', 
                  color: templateConfig.primaryColor, 
                  fontWeight: 'bold',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  Admission No
                </Text>
                <div>
                  <Text style={{ 
                    fontSize: '14px', 
                    fontWeight: 'bold', 
                    color: templateConfig.textColor,
                    textShadow: styleVariations.textShadow
                  }}>
                    {cardData.studentId || 'ADM001'}
                  </Text>
                </div>
              </div>

              <div style={{ width: '100%' }}>
                <Text style={{ 
                  fontSize: '12px', 
                  color: templateConfig.primaryColor, 
                  fontWeight: 'bold',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  Class
                </Text>
                <div>
                  <Text style={{ 
                    fontSize: '14px', 
                    fontWeight: 'bold', 
                    color: templateConfig.textColor,
                    textShadow: styleVariations.textShadow
                  }}>
                    {cardData.class || 'Class Name'}
                  </Text>
                </div>
              </div>

              {cardData.gender && (
                <div style={{ width: '100%' }}>
                  <Text style={{ fontSize: '12px', color: templateConfig.primaryColor, fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Gender
                  </Text>
                  <div>
                    <Text style={{ fontSize: '14px', fontWeight: 'bold', color: templateConfig.textColor }}>
                      {cardData.gender}
                    </Text>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* QR is on the back side for all orientations */}

          <div style={{
            marginTop: 'auto',
            paddingTop: '8px',
            borderTop: `1px solid ${templateConfig.primaryColor}40`,
            textAlign: 'center',
          }}>
            <Text style={{ 
              fontSize: '12px', 
              color: templateConfig.primaryColor,
              fontWeight: '500'
            }}>
              {new Date().getFullYear()} Academic Session
            </Text>
          </div>
        </>
      )}

      {/* Decorative elements based on style */}
      {templateConfig.style === 'modern' && (
        <>
          <div style={{
            position: 'absolute',
            top: '15%',
            right: '8%',
            width: '45px',
            height: '45px',
            borderRadius: '50%',
            background: `${templateConfig.primaryColor}25`,
            zIndex: 0,
          }} />
          <div style={{
            position: 'absolute',
            top: '65%',
            left: '12%',
            width: '30px',
            height: '30px',
            borderRadius: '50%',
            background: `${templateConfig.secondaryColor}40`,
            zIndex: 0,
          }} />
          <div style={{
            position: 'absolute',
            top: '35%',
            right: '25%',
            width: '20px',
            height: '20px',
            borderRadius: '50%',
            background: `${templateConfig.primaryColor}35`,
            zIndex: 0,
          }} />
          <div style={{
            position: 'absolute',
            bottom: '25%',
            left: '5%',
            width: '35px',
            height: '35px',
            borderRadius: '50%',
            background: `${templateConfig.secondaryColor}30`,
            zIndex: 0,
          }} />
          <div style={{
            position: 'absolute',
            top: '8%',
            left: '30%',
            width: '15px',
            height: '15px',
            borderRadius: '50%',
            background: `${templateConfig.primaryColor}20`,
            zIndex: 0,
          }} />
          <div style={{
            position: 'absolute',
            bottom: '15%',
            right: '15%',
            width: '25px',
            height: '25px',
            borderRadius: '50%',
            background: `${templateConfig.secondaryColor}50`,
            zIndex: 0,
          }} />
        </>
      )}

      {templateConfig.style === 'classic' && (
        <>
          <div style={{
            position: 'absolute',
            top: '16px',
            left: '16px',
            bottom: '16px',
            width: '2px',
            background: `linear-gradient(180deg, ${templateConfig.primaryColor}, transparent, ${templateConfig.primaryColor})`,
          }} />
          <div style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            bottom: '16px',
            width: '2px',
            background: `linear-gradient(180deg, ${templateConfig.primaryColor}, transparent, ${templateConfig.primaryColor})`,
          }} />
          
          {/* CSS-based flowing lines for PDF compatibility */}
          <div style={{
            position: 'absolute',
            bottom: '60px',
            left: '16px',
            width: '120px',
            height: '8px',
            background: `linear-gradient(90deg, ${templateConfig.primaryColor}40, ${templateConfig.secondaryColor}60, transparent)`,
            transform: 'rotate(15deg)',
            borderRadius: '4px',
            zIndex: 2,
          }} />
          <div style={{
            position: 'absolute',
            bottom: '52px',
            left: '20px',
            width: '115px',
            height: '5px',
            background: `linear-gradient(90deg, ${templateConfig.primaryColor}, ${templateConfig.secondaryColor}90, transparent)`,
            transform: 'rotate(15deg)',
            borderRadius: '2px',
            zIndex: 2,
          }} />
          
          <div style={{
            position: 'absolute',
            bottom: '40px',
            right: '20px',
            width: '100px',
            height: '10px',
            background: `linear-gradient(90deg, transparent, ${templateConfig.primaryColor}40, ${templateConfig.secondaryColor}60)`,
            transform: 'rotate(-20deg)',
            borderRadius: '5px',
            zIndex: 2,
          }} />
          <div style={{
            position: 'absolute',
            bottom: '30px',
            right: '24px',
            width: '95px',
            height: '6px',
            background: `linear-gradient(90deg, transparent, ${templateConfig.primaryColor}, ${templateConfig.secondaryColor}90)`,
            transform: 'rotate(-20deg)',
            borderRadius: '3px',
            zIndex: 2,
          }} />
          
          <div style={{
            position: 'absolute',
            bottom: '80px',
            left: '60px',
            width: '140px',
            height: '12px',
            background: `linear-gradient(90deg, ${templateConfig.primaryColor}40, ${templateConfig.secondaryColor}60, ${templateConfig.primaryColor}30, transparent)`,
            transform: 'rotate(25deg)',
            borderRadius: '6px',
            zIndex: 2,
          }} />
          <div style={{
            position: 'absolute',
            bottom: '68px',
            left: '64px',
            width: '135px',
            height: '8px',
            background: `linear-gradient(90deg, ${templateConfig.primaryColor}, ${templateConfig.secondaryColor}90, ${templateConfig.primaryColor}, transparent)`,
            transform: 'rotate(25deg)',
            borderRadius: '4px',
            zIndex: 2,
          }} />
        </>
      )}
    </div>
  );
};

export default ProfessionalPreview;
