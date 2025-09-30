import { MessageContext } from '@/context/messageContext';
import authService, { RegisterRequestDto } from '@/services/auth.service';
import userSlice, { setUser } from '@/store/userSlice';
import tokenService from '@/utils/tokenService';
import { Card, Col, InputNumber, Input, Button } from 'antd';
import FormItem from 'antd/es/form/FormItem';
import { Formik } from 'formik';
import { useRouter } from 'next/navigation';
import { useContext } from 'react';
import { LockOutlined, UserOutlined, MailOutlined } from '@ant-design/icons';

import * as Yup from 'yup';
export interface RegisterCardProps {
    setKey: React.Dispatch<React.SetStateAction<string>>;
}

export interface formModel {
    email: string;
    password: string;
    checkPassword: string;
    name: string;
}

export default function RegisterCard({ setKey }: RegisterCardProps) {
    const messageAPI = useContext(MessageContext);

    const validationSchema = Yup.object({
        email: Yup.string().email('Email không hợp lệ').required('Email không được để trống'),
        name: Yup.string().required('Tên không được để trống'),
        password: Yup.string().required('Mật khẩu không được để trống'),
        checkPassword: Yup.string()
            .required('Không được trống')
            .equals([Yup.ref('password'), null], 'Mật khẩu không khớp'),
    });

    const router = useRouter();

    const submit = async (values: formModel) => {
        try {
            const res = await authService.register(values as RegisterRequestDto);
            const { data } = res;

            tokenService.accessToken = data.accessToken;
            tokenService.refreshToken = data.refreshToken;
            tokenService.expiratedAt = data.expiredAt;
            messageAPI?.open({
                type: 'success',
                content: 'Đăng ký thành công!',
            });
            setUser(data);
            router.push('/');
        } catch (err: any) {
            messageAPI?.open({
                type: 'error',
                content: err.message,
            });
        }
    };
    return (
        <Col span={24} style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', background: 'linear-gradient(135deg, #e0e7ff 0%, #f0fdfa 100%)' }}>
            <Card
                style={{
                    width: 420,
                    height: 540,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    borderRadius: 16,
                    boxShadow: '0 4px 24px rgba(80, 112, 255, 0.15)',
                    background: 'rgba(255,255,255,0.95)',
                }}
                title={<h1 style={{ textAlign: 'center', fontWeight: 700, fontSize: 28, color: '#38bdf8', letterSpacing: 1 }}>Đăng Ký</h1>}
            >
                <div className="p-5">
                    <Formik
                        initialValues={{
                            email: '',
                            password: '',
                            checkPassword: '',
                            name: '',
                        }}
                        validationSchema={validationSchema}
                        onSubmit={submit}
                    >
                        {({ handleChange, handleSubmit, values, errors }) => (
                            <form onSubmit={handleSubmit}>
                                <FormItem
                                    label="Email"
                                    validateStatus={errors.email ? 'error' : 'validating'}
                                    required
                                >
                                    <Input
                                        name="email"
                                        value={values.email}
                                        onChange={handleChange}
                                        placeholder="Nhập email của bạn..."
                                        prefix={<MailOutlined style={{ color: '#38bdf8' }} />}
                                        size="large"
                                        style={{ borderRadius: 8 }}
                                    />
                                    <p style={{ color: 'red', fontWeight: 300, marginTop: 2 }}>
                                        {errors.email}
                                    </p>
                                </FormItem>
                                <FormItem
                                    label="Tên"
                                    validateStatus={errors.name ? 'error' : 'validating'}
                                    required
                                >
                                    <Input
                                        name="name"
                                        value={values.name}
                                        onChange={handleChange}
                                        placeholder="Nhập tên của bạn..."
                                        prefix={<UserOutlined style={{ color: '#38bdf8' }} />}
                                        size="large"
                                        style={{ borderRadius: 8 }}
                                    />
                                    <p style={{ color: 'red', fontWeight: 300, marginTop: 2 }}>
                                        {errors.name}
                                    </p>
                                </FormItem>
                                <FormItem
                                    label="Mật khẩu"
                                    validateStatus={errors.password ? 'error' : 'validating'}
                                    required
                                >
                                    <Input.Password
                                        name="password"
                                        value={values.password}
                                        onChange={handleChange}
                                        placeholder="Nhập mật khẩu..."
                                        prefix={<LockOutlined style={{ color: '#38bdf8' }} />}
                                        size="large"
                                        style={{ borderRadius: 8 }}
                                    />
                                    <p style={{ color: 'red', fontWeight: 300, marginTop: 2 }}>
                                        {errors.password}
                                    </p>
                                </FormItem>
                                <FormItem
                                    label="Nhập lại mật khẩu"
                                    validateStatus={errors.checkPassword ? 'error' : 'validating'}
                                    required
                                >
                                    <Input.Password
                                        name="checkPassword"
                                        value={values.checkPassword}
                                        onChange={handleChange}
                                        placeholder="Nhập lại mật khẩu..."
                                        prefix={<LockOutlined style={{ color: '#38bdf8' }} />}
                                        size="large"
                                        style={{ borderRadius: 8 }}
                                    />
                                    <p style={{ color: 'red', fontWeight: 300, marginTop: 2 }}>
                                        {errors.checkPassword}
                                    </p>
                                </FormItem>
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: 24 }}>
                                    <Button htmlType="submit" type="primary" size="large" style={{ width: '100%', borderRadius: 8, fontWeight: 600, background: 'linear-gradient(90deg, #38bdf8 0%, #6366f1 100%)', boxShadow: '0 2px 8px rgba(56,189,248,0.10)' }}>
                                        Đăng Ký
                                    </Button>
                                    <div style={{ marginTop: 16, color: '#64748b', fontWeight: 400 }}>
                                        Đã có tài khoản?{' '}
                                        <Button onClick={() => setKey('login')} type="link" style={{ color: '#38bdf8', fontWeight: 600, padding: 0 }}>
                                            Đăng nhập ngay
                                        </Button>
                                    </div>
                                </div>
                            </form>
                        )}
                    </Formik>
                </div>
            </Card>
        </Col>
    );
}
