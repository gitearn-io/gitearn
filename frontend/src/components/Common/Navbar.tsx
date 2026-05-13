import {
  Button,
  Flex,
  Icon,
  Input,
  InputGroup,
  InputLeftElement,
  useDisclosure,
} from "@chakra-ui/react"
import { FaPlus, FaSearch } from "react-icons/fa"

import AddUser from "../Admin/AddUser"
import AddItem from "../Items/AddItem"

interface NavbarProps {
  type: string
  searchValue?: string
  onSearchChange?: (value: string) => void
}

const Navbar = ({ type, searchValue, onSearchChange }: NavbarProps) => {
  const addUserModal = useDisclosure()
  const addItemModal = useDisclosure()
  const isSearchable = onSearchChange !== undefined

  return (
    <>
      <Flex py={8} gap={4}>
        {isSearchable && (
          <InputGroup w={{ base: "100%", md: "md" }}>
            <InputLeftElement pointerEvents="none">
              <Icon as={FaSearch} color="ui.dim" />
            </InputLeftElement>
            <Input
              type="search"
              placeholder={`Search ${type.toLowerCase()}s`}
              value={searchValue ?? ""}
              onChange={(event) => onSearchChange(event.target.value)}
              fontSize={{ base: "sm", md: "inherit" }}
              borderRadius="8px"
            />
          </InputGroup>
        )}
        <Button
          variant="primary"
          gap={1}
          fontSize={{ base: "sm", md: "inherit" }}
          onClick={type === "User" ? addUserModal.onOpen : addItemModal.onOpen}
        >
          <Icon as={FaPlus} /> Add {type}
        </Button>
        <AddUser isOpen={addUserModal.isOpen} onClose={addUserModal.onClose} />
        <AddItem isOpen={addItemModal.isOpen} onClose={addItemModal.onClose} />
      </Flex>
    </>
  )
}

export default Navbar
