import { yupResolver } from '@hookform/resolvers/yup';
import { useForm } from 'react-hook-form';
import * as yup from 'yup';
import Logo from '../../assets/gamers.svg';
import { Button } from '../../components/Button';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Form,
  InputContainer,
  LeftContainer,
  RightContainer,
  Title,
  Link,
} from './styles.js';

import { useUser } from '../../hooks/useUser.js';
import { api } from '../../services/api.js';

export function Register() {
  const navigate = useNavigate();
  const { status: sessionStatus } = useUser();

  const schema = yup
    .object({
      name: yup.string().required('O nome é Obrigatorio'),
      email: yup
        .string()
        .email('Digite um e-mail válido')
        .required('O e-mail é obrigatorio'),
      password: yup
        .string()
        .min(6, 'A senha deve ter pelo menos 6 caracteres')
        .required('Digite uma senha'),
      confirmPassword: yup
        .string()
        .oneOf([yup.ref('password')], 'As senhas devem ser iguais')
        .required('Confirmar sua senha'),
    })
    .required();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(schema),
  });

  const onSubmit = async ({ name, email, password }) => {
    try {
      const { status } = await api.post('/users', { name, email, password });
      if (status !== 201) throw new Error('Cadastro não confirmado.');
      toast.success('Conta criada com sucesso!');
      navigate('/login');
    } catch ({ response }) {
      if (response?.status === 400 && response.data?.message) {
        toast.error('Email ja cadastrado! Faça o login para continuar');
      } else {
        toast.error('Não foi possível criar a conta.');
      }
    }
  };

  return (
    <Container>
      <LeftContainer>
        <img src={Logo} alt="logo-Gamers" />
      </LeftContainer>
      <RightContainer>
        <Title>Criar Conta</Title>
        <Form onSubmit={handleSubmit(onSubmit)}>
          <InputContainer>
            <label>Name</label>
            <input type="text" {...register('name')} />
            <p>{errors?.name?.message}</p>
          </InputContainer>
          <InputContainer>
            <label>Email</label>
            <input type="email" {...register('email')} />
            <p>{errors?.email?.message}</p>
          </InputContainer>
          <InputContainer>
            <label>Senha</label>
            <input type="password" {...register('password')} />
            <p>{errors?.password?.message}</p>
          </InputContainer>
          <InputContainer>
            <label>Confirmar Senha</label>
            <input type="password" {...register('confirmPassword')} />
            <p>{errors?.confirmPassword?.message}</p>
          </InputContainer>
          <Button
            type="submit"
            disabled={isSubmitting || sessionStatus === 'checking'}
          >
            Criar Conta
          </Button>
        </Form>
        <p>
          Já possui conta? <Link to="/login">Clique aqui.</Link>
        </p>
      </RightContainer>
    </Container>
  );
}

//? => elvis operator , é como se fosse um if.
